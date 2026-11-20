import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { MatIcon } from '@angular/material/icon';

import { messageErreur as texteErreur } from '../../../../../../core/interceptors/error.interceptor';
import { CoursService } from '../../../../../../core/services/cours';
import { ChapitreDetail, CoursDetail, ModuleDetail } from '../../../../../../core/models/cours-detail.model';
import { STATUTS_COURS } from '../../../../../../core/models/cours.model';
import { EditeurCodeComponent } from '../../../../../../shared/editeur-code/editeur-code';
import { urlStockage } from '../../../../../../core/utils/url-stockage';
import { Location } from '@angular/common';

const NIVEAUX: Record<string, string> = {
  DEBUTANT: 'Débutant',
  INTERMEDIAIRE: 'Intermédiaire',
  AVANCE: 'Avancé',
};

@Component({
  selector: 'app-apercu-cours',
  standalone: true,
  imports: [MatIcon, EditeurCodeComponent],
  templateUrl: './apercu-cours.html',
  styleUrl: './apercu-cours.css',
})
export class ApercuCours implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private coursService = inject(CoursService);

  cours = signal<CoursDetail | null>(null);
  chargement = signal(true);
  messageErreur = signal('');
  private location = inject(Location);

  /** Chapitre affiché à droite. */
  chapitreSelectionneId = signal<number | null>(null);

  /** URL complète de l'image de couverture (le backend renvoie un chemin relatif). */
  readonly imageCouverture = computed(() => urlStockage(this.cours()?.image_couverture));

  readonly statuts = STATUTS_COURS;

  /** Modules et chapitres actifs uniquement (ce que voit l'apprenant). */
  readonly modules = computed<ModuleDetail[]>(() =>
    (this.cours()?.modules ?? [])
      .filter((m) => m.actif !== false)
      .map((m) => ({ ...m, chapitres: (m.chapitres ?? []).filter((c) => c.actif !== false) })),
  );

  readonly chapitres = computed<ChapitreDetail[]>(() => this.modules().flatMap((m) => m.chapitres));

  readonly chapitreSelectionne = computed(
    () => this.chapitres().find((c) => c.id === this.chapitreSelectionneId()) ?? null,
  );

  /** Position du chapitre sélectionné (pour « Précédent / Suivant »). */
  readonly indexChapitre = computed(() =>
    this.chapitres().findIndex((c) => c.id === this.chapitreSelectionneId()),
  );

  readonly chiffres = computed(() => {
    const chapitres = this.chapitres();
    return {
      modules: this.modules().length,
      chapitres: chapitres.length,
      duree: chapitres.reduce((t, c) => t + (c.duree_estimee ?? 0), 0),
      xp: chapitres.reduce((t, c) => t + (c.xp_recompense ?? 0), 0),
      quiz: chapitres.filter((c) => c.quiz && c.quiz.actif !== false).length,
    };
  });

  readonly statut = computed(() => {
    const valeur = this.cours()?.statut?.value;
    return valeur ? this.statuts[valeur] : null;
  });

  /** On peut continuer vers la soumission seulement si le cours est encore modifiable. */
  readonly modifiable = computed(() => {
    const valeur = this.cours()?.statut?.value;
    return valeur === 'BROUILLON' || valeur === 'REFUSE' || valeur === 'PUBLIE';
  });

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));

    if (!id || isNaN(id)) {
      this.messageErreur.set('Identifiant du cours invalide.');
      this.chargement.set(false);
      return;
    }

    this.chargerCours(id);
  }

  chargerCours(id: number): void {
    this.chargement.set(true);
    this.messageErreur.set('');

    this.coursService.getCoursById(id).subscribe({
      next: (reponse) => {
        this.cours.set(reponse.data);
        this.chapitreSelectionneId.set(this.chapitres()[0]?.id ?? null);
        this.chargement.set(false);
      },
      error: (erreur) => {
        this.messageErreur.set(texteErreur(erreur));
        this.chargement.set(false);
      },
    });
  }

  selectionnerChapitre(id: number): void {
    this.chapitreSelectionneId.set(id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  chapitreVoisin(decalage: -1 | 1): void {
    const voisin = this.chapitres()[this.indexChapitre() + decalage];
    if (voisin) this.selectionnerChapitre(voisin.id);
  }

  libelleNiveau(niveau: unknown): string {
    const valeur = typeof niveau === 'string' ? niveau : (niveau as { value?: string })?.value ?? '';
    return NIVEAUX[valeur] ?? valeur;
  }

  libelleLangue(langue: unknown): string {
    const valeur = (typeof langue === 'string' ? langue : (langue as { value?: string })?.value ?? '').toUpperCase();
    return valeur === 'FR' ? 'Français' : valeur === 'EN' ? 'Anglais' : valeur;
  }

  dureeLisible(minutes: number): string {
    if (!minutes) return '—';
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return h ? `${h} h${m ? ' ' + String(m).padStart(2, '0') : ''}` : `${m} min`;
  }

  retournerCreation(): void {
    const id = this.cours()?.id;

    if (id) {
      this.router.navigate(['/encadreur/cours', id, 'modifier'], { queryParams: { etape: 3 } });
    } else {
      this.router.navigate(['/encadreur/cours/nouveau']);
    }
  }

  continuerVersPublication(): void {
    const id = this.cours()?.id;

    if (id) {
      this.router.navigate(['/encadreur/cours', id, 'modifier'], { queryParams: { etape: 4 } });
    }
  }

  /** Revient à la page précédente ; à défaut (aperçu ouvert directement), à « Mes cours ». */
  /** Revient à la page précédente ; à défaut (aperçu ouvert directement), à « Mes cours ». */
  /** Revient à la page précédente ; à défaut (aperçu ouvert directement), à « Mes cours ». */
  retour(): void {
    const pagePrecedente = this.router.lastSuccessfulNavigation()?.previousNavigation;

    if (pagePrecedente) {
      this.location.back();
    } else {
      this.router.navigate(['/encadreur/cours']);
    }
  }
}
