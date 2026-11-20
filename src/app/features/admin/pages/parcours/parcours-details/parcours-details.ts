import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CdkDrag, CdkDragDrop, CdkDragHandle, CdkDragPlaceholder, CdkDropList, moveItemInArray } from '@angular/cdk/drag-drop';
import { MatIcon } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Observable, Subject, debounceTime, finalize } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { messageErreur as texteErreur } from '../../../../../core/interceptors/error.interceptor';
import { ParcoursAdminService } from '../../../../../core/services/parcours-admin';
import { ValidationCoursService } from '../../../../../core/services/validation-cours.service';
import { Cours } from '../../../../../core/models/cours.model';
import {
  CoursDuParcours, Parcours, ProjetParcours, STATUTS_PARCOURS, statutParcours,
} from '../../../../../core/models/parcours.model';
import { Confirmation } from '../../../../../shared/confirmation/confirmation';
import { ParcoursFormulaire } from '../parcours-formulaire/parcours-formulaire';
import { ProjetFormulaire } from '../projet-formulaire/projet-formulaire';

type Action =
  | 'publier'
  | 'archiver'
  | 'supprimer'
  | { retirer: CoursDuParcours }
  | { supprimerProjet: ProjetParcours };

const MIN_COURS = 2;

const NIVEAUX: Record<string, string> = { DEBUTANT: 'Débutant', INTERMEDIAIRE: 'Intermédiaire', AVANCE: 'Avancé' };

@Component({
  selector: 'app-parcours-details',
  standalone: true,
  imports: [
    FormsModule, RouterLink, MatIcon, Confirmation, ParcoursFormulaire, ProjetFormulaire,
    CdkDropList, CdkDrag, CdkDragHandle, CdkDragPlaceholder,
  ],
  templateUrl: './parcours-details.html',
  styleUrl: './parcours-details.css',
})
export class ParcoursDetails implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private service = inject(ParcoursAdminService);
  private coursService = inject(ValidationCoursService);
  private snack = inject(MatSnackBar);

  readonly statuts = STATUTS_PARCOURS;
  readonly minCours = MIN_COURS;

  parcours = signal<Parcours | null>(null);
  chargement = signal(true);
  erreur = signal('');

  /** Une opération sur la composition est en cours (bloque le glisser-déposer). */
  occupe = signal(false);

  edition = signal(false);
  /** Fenêtre du projet : null = fermée, 'nouveau' = création, sinon le projet modifié. */
  projetEdition = signal<ProjetParcours | 'nouveau' | null>(null);

  /** Projet dont l'activation / désactivation est en cours (grise son interrupteur). */
  projetEnBascule = signal<number | null>(null);

  action = signal<Action | null>(null);
  actionEnCours = signal(false);

  // Fenêtre d'ajout de cours
  ajout = signal(false);
  catalogue = signal<Cours[]>([]);
  chargementCatalogue = signal(false);
  rechercheCatalogue = signal('');
  selection = signal<Set<number>>(new Set());
  private rechercheCatalogue$ = new Subject<void>();

  // ============== Dérivés ==============

  statut = computed(() => statutParcours(this.parcours()));
  lectureSeule = computed(() => this.statut() === 'ARCHIVE');
  cours = computed(() => this.parcours()?.cours ?? []);
  projets = computed(() => this.parcours()?.projets ?? []);
  inscrits = computed(() => this.parcours()?.inscriptions_count ?? 0);

  /** Un projet sans champ « actif » est considéré actif. */
  projetsActifs = computed(() => this.projets().filter((p) => p.actif !== false));

  coursObligatoires = computed(() => this.cours().filter((c) => c.obligatoire));
  coursNonPublies = computed(() => this.cours().filter((c) => c.statut !== 'PUBLIE'));
  obligatoiresNonPublies = computed(() => this.coursObligatoires().filter((c) => c.statut !== 'PUBLIE'));

  /** Règle 5 : conditions de publication, affichées comme une liste de contrôle. */
  controles = computed(() => [
    { ok: this.cours().length >= MIN_COURS, texte: `Au moins ${MIN_COURS} cours (${this.cours().length})` },
    { ok: this.coursObligatoires().length > 0, texte: 'Au moins un cours obligatoire' },
    {
      ok: this.coursObligatoires().length > 0 && this.obligatoiresNonPublies().length === 0,
      texte: 'Tous les cours obligatoires sont publiés',
    },
    { ok: this.projetsActifs().length > 0, texte: `Au moins un projet actif (${this.projetsActifs().length})` },
  ]);

  publiable = computed(() => this.controles().every((c) => c.ok));

  dejaDansParcours = computed(() => new Set(this.cours().map((c) => c.id)));

  constructor() {
    this.rechercheCatalogue$.pipe(debounceTime(350), takeUntilDestroyed()).subscribe(() => this.chargerCatalogue());
  }

  ngOnInit(): void {
    this.charger();
  }

  charger(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!id) {
      this.erreur.set('Identifiant invalide.');
      this.chargement.set(false);
      return;
    }

    this.chargement.set(true);
    this.service
      .consulter(id)
      .pipe(finalize(() => this.chargement.set(false)))
      .subscribe({
        next: (p) => this.parcours.set(p),
        error: (err) => this.erreur.set(texteErreur(err)),
      });
  }

  libelleNiveau(niveau: string | null): string {
    return niveau ? NIVEAUX[niveau] ?? niveau : '';
  }

  /** Exécute une opération de composition et remplace le parcours par la réponse. */
  private composer(requete: Observable<Parcours>, message: string): void {
    this.occupe.set(true);
    requete.pipe(finalize(() => this.occupe.set(false))).subscribe({
      next: (p) => {
        this.parcours.set(p);
        if (message) this.snack.open(message, 'OK', { duration: 2500 });
      },
      error: (err) => {
        this.snack.open(texteErreur(err), 'Fermer', { duration: 6000 });
        this.charger(); // On revient à l'état réel du serveur.
      },
    });
  }

  // ============== Ordre (glisser-déposer) ==============

  deposer(evenement: CdkDragDrop<CoursDuParcours[]>): void {
    const p = this.parcours();
    if (!p || evenement.previousIndex === evenement.currentIndex) return;

    // Affichage immédiat, confirmé ensuite par le serveur.
    const liste = [...this.cours()];
    const deplace = liste[evenement.previousIndex];
    moveItemInArray(liste, evenement.previousIndex, evenement.currentIndex);
    this.parcours.set({ ...p, cours: liste.map((c, i) => ({ ...c, ordre: i + 1 })) });

    this.composer(this.service.modifierCours(p.id, deplace.id, { ordre: evenement.currentIndex + 1 }), '');
  }

  basculerObligatoire(c: CoursDuParcours): void {
    const p = this.parcours();
    if (!p || this.occupe()) return;

    const nouvelleValeur = !c.obligatoire;

    // Affichage immédiat.
    this.parcours.set({
      ...p,
      cours: (p.cours ?? []).map((x) => (x.id === c.id ? { ...x, obligatoire: nouvelleValeur } : x)),
    });

    this.composer(
      this.service.modifierCours(p.id, c.id, { obligatoire: nouvelleValeur }),
      nouvelleValeur ? `« ${c.titre} » est maintenant obligatoire.` : `« ${c.titre} » est maintenant facultatif.`,
    );
  }

  // ============== Projets : activer / désactiver ==============

  /**
   * Règle 29 : un projet désactivé n'est plus attribué ni exigé ; ses rendus sont conservés.
   * Le serveur refuse de désactiver le dernier projet actif d'un parcours publié (règle 5).
   */
  basculerActifProjet(projet: ProjetParcours): void {
    if (this.projetEnBascule() !== null || this.lectureSeule()) return;

    const actif = projet.actif === false;
    this.projetEnBascule.set(projet.id);

    const requete = actif ? this.service.activerProjet(projet.id) : this.service.desactiverProjet(projet.id);

    requete.pipe(finalize(() => this.projetEnBascule.set(null))).subscribe({
      next: () => {
        this.snack.open(
          actif
            ? `« ${projet.titre} » est de nouveau actif : il est attribué aux inscrits qui ont terminé les cours obligatoires.`
            : `« ${projet.titre} » est désactivé : il n’est plus exigé, ses rendus sont conservés.`,
          'OK',
          { duration: 4000 },
        );
        this.charger();
      },
      error: (err) => this.snack.open(texteErreur(err), 'Fermer', { duration: 7000 }),
    });
  }

  enBasculeProjet(projet: ProjetParcours): boolean {
    return this.projetEnBascule() === projet.id;
  }

  // ============== Ajout de cours ==============

  ouvrirAjout(): void {
    this.selection.set(new Set());
    this.rechercheCatalogue.set('');
    this.ajout.set(true);
    this.chargerCatalogue();
  }

  surRechercheCatalogue(texte: string): void {
    this.rechercheCatalogue.set(texte);
    this.rechercheCatalogue$.next();
  }

  /** Seuls les cours publiés sont proposés. */
  chargerCatalogue(): void {
    this.chargementCatalogue.set(true);
    this.coursService
      .lister(1, 'PUBLIE', this.rechercheCatalogue())
      .pipe(finalize(() => this.chargementCatalogue.set(false)))
      .subscribe({
        next: (r) => this.catalogue.set(r.data ?? []),
        error: () => this.catalogue.set([]),
      });
  }

  basculerSelection(id: number): void {
    if (this.dejaDansParcours().has(id)) return;
    this.selection.update((s) => {
      const copie = new Set(s);
      copie.has(id) ? copie.delete(id) : copie.add(id);
      return copie;
    });
  }

  confirmerAjout(): void {
    const p = this.parcours();
    const ids = [...this.selection()];
    if (!p || ids.length === 0) return;

    this.occupe.set(true);
    this.service
      .ajouterCours(p.id, ids.map((id) => ({ cours_id: id, obligatoire: true })))
      .pipe(finalize(() => this.occupe.set(false)))
      .subscribe({
        next: (maj) => {
          this.parcours.set(maj);
          this.ajout.set(false);
          this.snack.open(`${ids.length} cours ajouté(s) au parcours.`, 'OK', { duration: 3000 });
        },
        error: (err) => this.snack.open(texteErreur(err), 'Fermer', { duration: 6000 }),
      });
  }

  auteurCours(c: Cours): string {
    const a = c.auteur as any;
    return a?.nom ?? [a?.utilisateur?.prenom, a?.utilisateur?.nom].filter(Boolean).join(' ') ?? '';
  }

  // ============== Actions (confirmation) ==============

  titreAction(a: Action): string {
    const titre = this.parcours()?.titre ?? '';
    if (a === 'publier') return `Publier « ${titre} » ?`;
    if (a === 'archiver') return `Archiver « ${titre} » ?`;
    if (a === 'supprimer') return `Supprimer « ${titre} » ?`;
    if ('supprimerProjet' in a) return `Retirer le projet « ${a.supprimerProjet.titre} » ?`;
    return `Retirer « ${a.retirer.titre} » du parcours ?`;
  }

  messageAction(a: Action): string {
    if (a === 'publier') return 'Le parcours apparaîtra dans le catalogue et les apprenants pourront s\'y inscrire.';
    if (a === 'archiver') return 'Le parcours sera retiré du catalogue. L\'archivage est définitif ; les inscrits gardent leur progression.';
    if (a === 'supprimer') return 'Le brouillon et sa composition seront supprimés définitivement.';
    if ('supprimerProjet' in a) {
      return (a.supprimerProjet.rendus_count ?? 0) > 0
        ? 'Ce projet a déjà été attribué à des apprenants : il sera désactivé (plus attribué ni exigé), et ses rendus seront conservés.'
        : 'Ce projet n’a été attribué à personne : il sera supprimé définitivement.';
    }
    return 'Le cours reste disponible dans le catalogue ; il quitte seulement ce parcours.';
  }

  iconeAction(a: Action): string {
    if (a === 'publier') return 'publish';
    if (a === 'archiver') return 'inventory_2';
    if (a === 'supprimer' || (typeof a === 'object' && 'supprimerProjet' in a)) return 'delete';
    return 'remove_circle';
  }

  libelleAction(a: Action): string {
    if (a === 'publier') return 'Publier';
    if (a === 'archiver') return 'Archiver';
    if (a === 'supprimer') return 'Supprimer';
    if (typeof a === 'object' && 'supprimerProjet' in a) {
      return (a.supprimerProjet.rendus_count ?? 0) > 0 ? 'Désactiver' : 'Supprimer';
    }
    return 'Retirer';
  }

  confirmerAction(): void {
    const a = this.action();
    const p = this.parcours();
    if (!a || !p) return;

    // Retrait d'un projet final : suppression réelle, ou désactivation s'il a déjà été attribué (règle 29).
    if (typeof a === 'object' && 'supprimerProjet' in a) {
      this.actionEnCours.set(true);
      this.service
        .supprimerProjet(a.supprimerProjet.id)
        .pipe(finalize(() => this.actionEnCours.set(false)))
        .subscribe({
          next: (reponse: any) => {
            this.action.set(null);
            this.snack.open(
              reponse?.resultat === 'desactive'
                ? 'Projet désactivé : il avait déjà été attribué, ses rendus sont conservés.'
                : 'Projet supprimé.',
              'OK',
              { duration: 4000 },
            );
            this.charger();
          },
          error: (err) => {
            this.action.set(null);
            this.snack.open(texteErreur(err), 'Fermer', { duration: 7000 });
          },
        });
      return;
    }

    // Retrait d'un cours
    if (typeof a === 'object' && 'retirer' in a) {
      this.action.set(null);
      this.composer(this.service.retirerCours(p.id, a.retirer.id), `« ${a.retirer.titre} » retiré du parcours.`);
      return;
    }

    this.actionEnCours.set(true);

    // Suppression du parcours
    if (a === 'supprimer') {
      this.service.supprimer(p.id).pipe(finalize(() => this.actionEnCours.set(false))).subscribe({
        next: () => {
          this.snack.open('Parcours supprimé.', 'OK', { duration: 3000 });
          this.router.navigate(['/admin/parcours']);
        },
        error: (err) => {
          this.action.set(null);
          this.snack.open(texteErreur(err), 'Fermer', { duration: 6000 });
        },
      });
      return;
    }

    // Publication ou archivage
    const requete = a === 'publier' ? this.service.publier(p.id) : this.service.archiver(p.id);
    requete.pipe(finalize(() => this.actionEnCours.set(false))).subscribe({
      next: (maj) => {
        this.action.set(null);
        this.parcours.set(maj);
        this.snack.open(a === 'publier' ? 'Parcours publié.' : 'Parcours archivé.', 'OK', { duration: 3000 });
      },
      error: (err) => {
        this.action.set(null);
        this.snack.open(texteErreur(err), 'Fermer', { duration: 7000 });
      },
    });
  }

  // ============== Après fenêtres ==============

  apresEdition(p: Parcours): void {
    this.edition.set(false);
    this.parcours.set(p);
    this.snack.open('Parcours mis à jour.', 'OK', { duration: 2500 });
  }

  apresProjet(): void {
    const creation = this.projetEdition() === 'nouveau';
    this.projetEdition.set(null);
    this.snack.open(creation ? 'Projet final ajouté.' : 'Projet mis à jour.', 'OK', { duration: 3000 });
    this.charger();
  }
}
