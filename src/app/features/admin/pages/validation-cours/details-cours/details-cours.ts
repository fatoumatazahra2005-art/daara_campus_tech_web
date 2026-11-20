import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatIcon } from '@angular/material/icon';
import { finalize } from 'rxjs';

import { messageErreur as texteErreur } from '../../../../../core/interceptors/error.interceptor';
import { STATUTS_COURS, StatutCours } from '../../../../../core/models/cours.model';
import { ChapitreDetail, CoursDetail, ModuleDetail } from '../../../../../core/models/cours-detail.model';
import { ValidationCoursService } from '../../../../../core/services/validation-cours.service';
import { urlStockage } from '../../../../../core/utils/url-stockage';

type Confirmation = 'valider' | 'archiver' | null;

const NIVEAUX: Record<string, string> = { DEBUTANT: 'Débutant', INTERMEDIAIRE: 'Intermédiaire', AVANCE: 'Avancé' };
const LANGUES: Record<string, string> = { FR: 'Français', EN: 'Anglais' };
const TYPES_QUESTION: Record<string, string> = {
  CHOIX_UNIQUE: 'Choix unique',
  CHOIX_MULTIPLE: 'Choix multiple',
  VRAI_FAUX: 'Vrai / Faux',
};

const MOTIF_MIN = 10;

@Component({
  selector: 'app-details-cours',
  standalone: true,
  imports: [DatePipe, FormsModule, RouterLink, MatIcon],
  templateUrl: './details-cours.html',
  styleUrl: './details-cours.css',
})
export class DetailsCours implements OnInit {
  private route = inject(ActivatedRoute);
  private validationCoursService = inject(ValidationCoursService);

  readonly statuts = STATUTS_COURS;
  readonly motifMin = MOTIF_MIN;

  /** Ouvert depuis un parcours : consultation seule, sans action. */
  readonly depuisParcours = this.route.snapshot.queryParamMap.get('depuis') === 'parcours';
  readonly parcoursId = Number(this.route.snapshot.queryParamMap.get('parcours')) || null;

  cours = signal<CoursDetail | null>(null);

  chargement = signal(false);
  erreur = signal<string | null>(null);
  actionEnCours = signal(false);
  messageSucces = signal<string | null>(null);

  motifRefus = signal('');
  afficherFormulaireRefus = signal(false);
  erreurRefus = signal<string | null>(null);

  confirmation = signal<Confirmation>(null);

  modulesOuverts = signal<Set<number>>(new Set());
  chapitresOuverts = signal<Set<number>>(new Set());

  // ============== Dérivés ==============

  statut = computed<StatutCours | null>(() => this.valeur(this.cours()?.statut) as StatutCours | null);
  enAttente = computed(() => this.statut() === 'EN_ATTENTE_VALIDATION');
  aRelire = computed(() => !!this.cours()?.a_relire);

  /** L'admin peut archiver un cours publié, en attente ou refusé. */
  peutArchiver = computed(() => ['PUBLIE', 'EN_ATTENTE_VALIDATION', 'REFUSE'].includes(this.statut() ?? ''));

  modulesActifs = computed(() => (this.cours()?.modules ?? []).filter((m) => m.actif !== false));

  chapitresActifs = computed(() =>
    this.modulesActifs().flatMap((m) => (m.chapitres ?? []).filter((c) => c.actif !== false)),
  );

  chapitresSansBloc = computed(() => this.chapitresActifs().filter((c) => this.blocsActifs(c).length === 0));

  nombreQuiz = computed(() => this.chapitresActifs().filter((c) => c.quiz && c.quiz.actif !== false).length);

  projets = computed<any[]>(() => {
    const c = this.cours() as any;
    return c?.projets_guides ?? c?.projetsGuides ?? [];
  });

  conformeRG1 = computed(() => this.chapitresActifs().length > 0 && this.chapitresSansBloc().length === 0);

  motifValide = computed(() => this.motifRefus().trim().length >= MOTIF_MIN);

  // ============== Chargement ==============

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));

    if (!id || isNaN(id)) {
      this.erreur.set('Identifiant du cours invalide.');
      return;
    }

    this.chargerCours(id);
  }

  chargerCours(id: number): void {
    this.chargement.set(true);
    this.erreur.set(null);

    this.validationCoursService
      .consulter(id)
      .pipe(finalize(() => this.chargement.set(false)))
      .subscribe({
        next: (reponse) => {
          this.cours.set(reponse);
          const premier = reponse?.modules?.[0]?.id;
          if (premier && this.modulesOuverts().size === 0) {
            this.modulesOuverts.set(new Set([premier]));
          }
        },
        error: (err) => this.erreur.set(texteErreur(err) || 'Impossible de charger les détails du cours.'),
      });
  }

  // ============== Validation / archivage ==============

  demanderValidation(): void {
    this.confirmation.set('valider');
  }

  demanderArchivage(): void {
    this.confirmation.set('archiver');
  }

  annulerConfirmation(): void {
    if (!this.actionEnCours()) this.confirmation.set(null);
  }

  confirmer(): void {
    const action = this.confirmation();
    if (action === 'valider') this.validerCours();
    if (action === 'archiver') this.archiverCours();
  }

  validerCours(): void {
    const id = this.cours()?.id;
    if (!id) return;

    this.lancerAction();
    this.validationCoursService
      .valider(id)
      .pipe(finalize(() => this.actionEnCours.set(false)))
      .subscribe({
        next: () => {
          this.confirmation.set(null);
          this.messageSucces.set('Le cours a été validé : il est maintenant publié dans le catalogue.');
          this.chargerCours(id);
        },
        error: (err) => {
          this.confirmation.set(null);
          this.erreur.set(texteErreur(err) || 'Impossible de valider ce cours.');
        },
      });
  }

  archiverCours(): void {
    const id = this.cours()?.id;
    if (!id) return;

    this.lancerAction();
    this.validationCoursService
      .archiver(id)
      .pipe(finalize(() => this.actionEnCours.set(false)))
      .subscribe({
        next: () => {
          this.confirmation.set(null);
          this.messageSucces.set('Le cours a été archivé. Il n’apparaît plus dans le catalogue.');
          this.chargerCours(id);
        },
        error: (err) => {
          this.confirmation.set(null);
          this.erreur.set(texteErreur(err) || 'Impossible d’archiver ce cours.');
        },
      });
  }

  /** Les modifications de l'encadreur sur ce cours publié ont été relues. */
  marquerRelu(): void {
    const id = this.cours()?.id;
    if (!id) return;

    this.lancerAction();
    this.validationCoursService
      .marquerRelu(id)
      .pipe(finalize(() => this.actionEnCours.set(false)))
      .subscribe({
        next: () => {
          this.messageSucces.set('Modifications relues : le cours n’est plus signalé.');
          this.chargerCours(id);
        },
        error: (err) => this.erreur.set(texteErreur(err) || 'Impossible de marquer le cours comme relu.'),
      });
  }

  // ============== Refus ==============

  ouvrirFormulaireRefus(): void {
    this.motifRefus.set('');
    this.erreurRefus.set(null);
    this.afficherFormulaireRefus.set(true);
  }

  fermerFormulaireRefus(): void {
    if (!this.actionEnCours()) this.afficherFormulaireRefus.set(false);
  }

  proposerMotif(): void {
    const titres = this.chapitresSansBloc().map((ch) => ch.titre).join(', ');
    this.motifRefus.set(`Les chapitres suivants n'ont aucun contenu : ${titres}.`);
    this.erreurRefus.set(null);
  }

  refuserCours(): void {
    const id = this.cours()?.id;
    const motif = this.motifRefus().trim();

    if (!motif) {
      this.erreurRefus.set('Veuillez saisir le motif du refus.');
      return;
    }
    if (motif.length < MOTIF_MIN) {
      this.erreurRefus.set(`Le motif doit contenir au moins ${MOTIF_MIN} caractères pour aider l'encadreur.`);
      return;
    }
    if (!id) {
      this.erreur.set('Identifiant du cours invalide.');
      return;
    }

    this.erreurRefus.set(null);
    this.lancerAction();

    this.validationCoursService
      .refuser(id, motif)
      .pipe(finalize(() => this.actionEnCours.set(false)))
      .subscribe({
        next: () => {
          this.afficherFormulaireRefus.set(false);
          this.messageSucces.set('Le cours a été refusé. L’encadreur verra votre motif.');
          this.chargerCours(id);
        },
        error: (err) => this.erreurRefus.set(texteErreur(err) || 'Impossible de refuser ce cours.'),
      });
  }

  private lancerAction(): void {
    this.actionEnCours.set(true);
    this.erreur.set(null);
    this.messageSucces.set(null);
  }

  // ============== Dépliage ==============

  basculerModule(id: number): void {
    this.modulesOuverts.update((s) => this.basculer(s, id));
  }

  basculerChapitre(id: number): void {
    this.chapitresOuverts.update((s) => this.basculer(s, id));
  }

  toutDeplier(): void {
    const modules = this.cours()?.modules ?? [];
    this.modulesOuverts.set(new Set(modules.map((m) => m.id)));
    this.chapitresOuverts.set(new Set(modules.flatMap((m) => (m.chapitres ?? []).map((c) => c.id))));
  }

  toutReplier(): void {
    this.modulesOuverts.set(new Set());
    this.chapitresOuverts.set(new Set());
  }

  private basculer(s: Set<number>, id: number): Set<number> {
    const copie = new Set(s);
    copie.has(id) ? copie.delete(id) : copie.add(id);
    return copie;
  }

  // ============== Affichage ==============

  /** Lit une CodeList { value } ou une chaîne simple. */
  valeur(champ: unknown): string | null {
    if (!champ) return null;
    return typeof champ === 'string' ? champ : ((champ as { value?: string }).value ?? null);
  }

  libelleNiveau(): string {
    const v = this.valeur(this.cours()?.niveau) ?? '';
    return NIVEAUX[v] ?? v;
  }

  libelleLangue(): string {
    const v = (this.valeur(this.cours()?.langue) ?? '').toUpperCase();
    return LANGUES[v] ?? (v || '—');
  }

  libelleTypeQuestion(type: unknown): string {
    const v = this.valeur(type) ?? '';
    return TYPES_QUESTION[v] ?? v;
  }

  nomAuteur(): string {
    const auteur = this.cours()?.auteur as any;
    if (auteur?.nom && !auteur?.utilisateur) return auteur.nom;
    const u = auteur?.utilisateur ?? auteur;
    return [u?.prenom, u?.nom].filter(Boolean).join(' ') || '—';
  }

  imageCouverture(): string | null {
    return urlStockage(this.cours()?.image_couverture ?? null);
  }

  chapitresDe(m: ModuleDetail): ChapitreDetail[] {
    return [...(m.chapitres ?? [])].sort((a, b) => (a.ordre ?? 0) - (b.ordre ?? 0));
  }

  blocsActifs(c: ChapitreDetail): any[] {
    return [...((c.blocs as any[]) ?? [])]
      .filter((b) => b.actif !== false)
      .sort((a, b) => (a.ordre ?? 0) - (b.ordre ?? 0));
  }

  typeBloc(bloc: any): string {
    return (this.valeur(bloc.type_bloc ?? bloc.type) ?? 'TEXTE').toUpperCase();
  }

  imageBloc(bloc: any): string | null {
    return urlStockage(bloc.url_image ?? null);
  }

  etapes(projet: any): any[] {
    return [...(projet?.etapes ?? [])].sort((a: any, b: any) => (a.ordre ?? 0) - (b.ordre ?? 0));
  }

  titreChapitre(id: number | null | undefined): string | null {
    if (!id) return null;
    for (const m of this.cours()?.modules ?? []) {
      const ch = (m.chapitres ?? []).find((c) => c.id === id);
      if (ch) return ch.titre;
    }
    return null;
  }
}
