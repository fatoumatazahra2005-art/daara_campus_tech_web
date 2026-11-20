import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { MatIcon } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatSnackBar } from '@angular/material/snack-bar';
import { finalize } from 'rxjs';

import { messageErreur as texteErreur } from '../../../../core/interceptors/error.interceptor';
import { TechnologieAdminService } from '../../../../core/services/technologie-admin.service';
import { DonneesTechnologie, Technologie } from '../../../../core/models/technologie.model';
import { logoTechnologie, normaliserNomTechnologie } from '../../../../core/utils/logo-technologie';
import { Confirmation } from '../../../../shared/confirmation/confirmation';

type Filtre = 'TOUTES' | 'ACTIVES' | 'INACTIVES';

/** Couleurs décoratives des pastilles d'initiales (charte Dara). */
const PASTILLES = [
  { fond: '#EDE4FB', texte: '#6A2FC0' },
  { fond: '#FFF1E3', texte: '#C2410C' },
  { fond: '#E6F7F0', texte: '#157A52' },
  { fond: '#E8F0FE', texte: '#2B5FC4' },
  { fond: '#2B1A5E', texte: '#FFFFFF' },
];

@Component({
  selector: 'app-technologies',
  standalone: true,
  imports: [FormsModule, MatIcon, MatMenuModule, Confirmation],
  templateUrl: './technologies.html',
  styleUrl: './technologies.css',
})
export class TechnologiesComponent implements OnInit {
  private service = inject(TechnologieAdminService);
  private snack = inject(MatSnackBar);

  technologies = signal<Technologie[]>([]);
  chargement = signal(true);
  erreur = signal('');

  recherche = signal('');
  filtre = signal<Filtre>('TOUTES');

  /** Logos dont l'image n'a pas pu être chargée : on affiche alors les initiales. */
  logosEnErreur = signal<Set<string>>(new Set());

  // Formulaire (fenêtre) : null = fermé, 'nouvelle' = création, sinon la technologie modifiée.
  edition = signal<Technologie | 'nouvelle' | null>(null);
  f: DonneesTechnologie = this.formulaireVide();
  erreurs = signal<Record<string, string>>({});
  erreurForm = signal('');
  enregistrement = signal(false);

  aSupprimer = signal<Technologie | null>(null);
  suppressionEnCours = signal(false);
  basculeEnCours = signal<number | null>(null);

  compteurs = computed(() => {
    const t = this.technologies();
    return {
      TOUTES: t.length,
      ACTIVES: t.filter((x) => x.actif).length,
      INACTIVES: t.filter((x) => !x.actif).length,
    };
  });

  filtrees = computed(() => {
    const texte = this.recherche().trim().toLowerCase();
    return this.technologies().filter((t) => {
      if (this.filtre() === 'ACTIVES' && !t.actif) return false;
      if (this.filtre() === 'INACTIVES' && t.actif) return false;
      return !texte || t.nom.toLowerCase().includes(texte) || (t.description ?? '').toLowerCase().includes(texte);
    });
  });

  readonly onglets: { valeur: Filtre; libelle: string }[] = [
    { valeur: 'TOUTES', libelle: 'Toutes' },
    { valeur: 'ACTIVES', libelle: 'Actives' },
    { valeur: 'INACTIVES', libelle: 'Inactives' },
  ];

  ngOnInit(): void {
    this.charger();
  }

  charger(): void {
    this.chargement.set(true);
    this.erreur.set('');
    this.service
      .lister()
      .pipe(finalize(() => this.chargement.set(false)))
      .subscribe({
        next: (liste) => this.technologies.set(liste),
        error: (err) => this.erreur.set(texteErreur(err)),
      });
  }

  // ============== Affichage ==============

  logo(nom: string, icone: string | null | undefined): string | null {
    const url = logoTechnologie(nom, icone);
    return url && !this.logosEnErreur().has(url) ? url : null;
  }

  logoIntrouvable(url: string): void {
    this.logosEnErreur.update((s) => new Set(s).add(url));
  }

  initiales(nom: string): string {
    const mots = nom.trim().split(/\s+/);
    return (mots.length > 1 ? mots[0][0] + mots[1][0] : nom.slice(0, 2)).toUpperCase();
  }

  pastille(nom: string) {
    const somme = [...nom].reduce((s, c) => s + c.charCodeAt(0), 0);
    return PASTILLES[somme % PASTILLES.length];
  }

  utilisee(t: Technologie): boolean {
    return (t.cours_count ?? 0) > 0;
  }

  /** Suppression proposée uniquement si on sait qu'aucun cours ne l'utilise. */
  supprimable(t: Technologie): boolean {
    return t.cours_count === 0;
  }

  // ============== Formulaire ==============

  private formulaireVide(): DonneesTechnologie {
    return { nom: '', description: '', icone: '', actif: true };
  }

  ouvrirCreation(): void {
    this.f = this.formulaireVide();
    this.preparerFenetre('nouvelle');
  }

  ouvrirModification(t: Technologie): void {
    this.f = { nom: t.nom, description: t.description ?? '', icone: t.icone ?? '', actif: t.actif };
    this.preparerFenetre(t);
  }

  private preparerFenetre(cible: Technologie | 'nouvelle'): void {
    this.erreurs.set({});
    this.erreurForm.set('');
    this.edition.set(cible);
  }

  fermer(): void {
    if (!this.enregistrement()) this.edition.set(null);
  }

  effacer(champ: string): void {
    if (!this.erreurs()[champ]) return;
    const copie = { ...this.erreurs() };
    delete copie[champ];
    this.erreurs.set(copie);
  }

  /** Corrige l'écriture quand l'admin quitte le champ : « flutter » → « Flutter ». */
  normaliserNom(): void {
    this.f.nom = normaliserNomTechnologie(this.f.nom);
  }

  enregistrer(): void {
    const nom = normaliserNomTechnologie(this.f.nom);
    this.f.nom = nom;

    if (!nom) {
      this.erreurs.set({ nom: 'Le nom est obligatoire.' });
      return;
    }

    const cible = this.edition();

    // Doublon insensible à la casse, vérifié avant d'appeler l'API.
    const doublon = this.technologies().find(
      (t) => t.nom.trim().toLowerCase() === nom.toLowerCase() && (cible === 'nouvelle' || t.id !== cible?.id),
    );
    if (doublon) {
      this.erreurs.set({ nom: `La technologie « ${doublon.nom} » existe déjà.` });
      return;
    }

    const donnees: DonneesTechnologie = {
      nom,
      description: this.f.description?.trim() || null,
      icone: this.f.icone?.trim() || null,
      actif: this.f.actif,
    };

    const requete = cible === 'nouvelle' || cible === null
      ? this.service.creer(donnees)
      : this.service.modifier(cible.id, donnees);

    this.enregistrement.set(true);
    requete.pipe(finalize(() => this.enregistrement.set(false))).subscribe({
      next: () => {
        this.snack.open(cible === 'nouvelle' ? `« ${nom} » ajoutée.` : `« ${nom} » mise à jour.`, 'OK', { duration: 3000 });
        this.edition.set(null);
        this.charger();
      },
      error: (err: HttpErrorResponse) => {
        const champs = err.error?.errors as Record<string, string[]> | undefined;
        if (err.status === 422 && champs) {
          this.erreurs.set(Object.fromEntries(Object.entries(champs).map(([k, v]) => [k, v[0]])));
        } else {
          this.erreurForm.set(texteErreur(err));
        }
      },
    });
  }

  // ============== Activation ==============

  basculerActif(t: Technologie): void {
    this.basculeEnCours.set(t.id);
    this.service
      .modifier(t.id, { nom: t.nom, description: t.description, icone: t.icone, actif: !t.actif })
      .pipe(finalize(() => this.basculeEnCours.set(null)))
      .subscribe({
        next: (maj) => {
          this.technologies.update((liste) =>
            liste.map((x) => (x.id === t.id ? { ...x, ...maj, cours_count: maj.cours_count ?? x.cours_count } : x)),
          );
          this.snack.open(
            maj.actif ? `« ${t.nom} » est de nouveau proposée aux encadreurs.` : `« ${t.nom} » n'est plus proposée aux encadreurs.`,
            'OK',
            { duration: 3500 },
          );
        },
        error: (err) => this.snack.open(texteErreur(err), 'Fermer', { duration: 6000 }),
      });
  }

  // ============== Suppression ==============

  confirmerSuppression(): void {
    const t = this.aSupprimer();
    if (!t) return;

    this.suppressionEnCours.set(true);
    this.service
      .supprimer(t.id)
      .pipe(finalize(() => this.suppressionEnCours.set(false)))
      .subscribe({
        next: () => {
          this.aSupprimer.set(null);
          this.technologies.update((liste) => liste.filter((x) => x.id !== t.id));
          this.snack.open(`« ${t.nom} » supprimée.`, 'OK', { duration: 3000 });
        },
        error: (err) => {
          this.aSupprimer.set(null);
          this.snack.open(texteErreur(err), 'Fermer', { duration: 7000 });
        },
      });
  }
}
