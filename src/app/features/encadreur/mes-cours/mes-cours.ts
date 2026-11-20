import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatIcon } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { finalize } from 'rxjs';

import { messageErreur as texteErreur } from '../../../core/interceptors/error.interceptor';
import { Cours, STATUTS_COURS, StatutCours } from '../../../core/models/cours.model';
import { CoursService } from '../../../core/services/cours';
import { urlStockage } from '../../../core/utils/url-stockage';
import {
  LogosTechnologiesComponent,
  LogoTechnologieComponent,
} from '../../../shared/components/logo-technologie/logo-technologie';

type Filtre = 'TOUS' | StatutCours;

const NIVEAUX: Record<string, string> = {
  DEBUTANT: 'Débutant',
  INTERMEDIAIRE: 'Intermédiaire',
  AVANCE: 'Avancé',
};

@Component({
  selector: 'app-mes-cours',
  standalone: true,
  imports: [DatePipe, FormsModule, RouterLink, MatIcon, LogoTechnologieComponent,
    LogosTechnologiesComponent,],
  templateUrl: './mes-cours.html',
  styleUrl: './mes-cours.css',
})
export class MesCoursComponent implements OnInit {
  private coursService = inject(CoursService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private snackBar = inject(MatSnackBar);

  readonly statuts = STATUTS_COURS;

  readonly cours = signal<Cours[]>([]);
  readonly chargement = signal(true);
  readonly erreur = signal('');
  readonly actionEnCours = signal<number | null>(null);

  readonly filtre = signal<Filtre>('TOUS');
  readonly recherche = signal('');

  /** Onglets dans l'ordre d'affichage. */
  readonly onglets: { valeur: Filtre; libelle: string }[] = [
    { valeur: 'TOUS', libelle: 'Tous' },
    { valeur: 'BROUILLON', libelle: 'Brouillons' },
    { valeur: 'EN_ATTENTE_VALIDATION', libelle: 'En attente' },
    { valeur: 'PUBLIE', libelle: 'Publiés' },
    { valeur: 'REFUSE', libelle: 'Refusés' },
    { valeur: 'ARCHIVE', libelle: 'Archivés' },
  ];

  readonly compteurs = computed(() => {
    const c: Record<Filtre, number> = {
      TOUS: 0, BROUILLON: 0, EN_ATTENTE_VALIDATION: 0, PUBLIE: 0, REFUSE: 0, ARCHIVE: 0,
    };
    for (const cours of this.cours()) {
      c.TOUS++;
      const s = this.statutDe(cours);
      if (s) c[s]++;
    }
    return c;
  });

  /** Cours affichés : filtre de statut + recherche, triés du plus récent au plus ancien. */
  readonly coursFiltres = computed(() => {
    const filtre = this.filtre();
    const texte = this.recherche().trim().toLowerCase();

    return this.cours()
      .filter((c) => filtre === 'TOUS' || this.statutDe(c) === filtre)
      .filter((c) => !texte || c.titre.toLowerCase().includes(texte))
      .sort((a, b) => this.dateMaj(b).localeCompare(this.dateMaj(a)));
  });

  ngOnInit(): void {
    // ?statut=BROUILLON (ex. redirection depuis « Mes brouillons »)
    const statut = this.route.snapshot.queryParamMap.get('statut') as Filtre | null;
    if (statut && this.onglets.some((o) => o.valeur === statut)) {
      this.filtre.set(statut);
    }

    this.charger();
  }

  charger(): void {
    this.chargement.set(true);
    this.erreur.set('');

    this.coursService
      .getCours()
      .pipe(finalize(() => this.chargement.set(false)))
      .subscribe({
        next: (reponse) => this.cours.set(reponse?.data ?? []),
        error: (err) => this.erreur.set(texteErreur(err)),
      });
  }

  choisirFiltre(filtre: Filtre): void {
    this.filtre.set(filtre);
    // Garde le filtre dans l'adresse (retour arrière, partage du lien).
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { statut: filtre === 'TOUS' ? null : filtre },
      replaceUrl: true,
    });
  }

  // ============== Lecture ==============

  statutDe(c: Cours): StatutCours | null {
    const brut = c.statut as unknown;
    const valeur = typeof brut === 'string' ? brut : (brut as { value?: string })?.value;
    return valeur && valeur in STATUTS_COURS ? (valeur as StatutCours) : null;
  }

  /** Cours publié modifié, en attente de relecture par l'administrateur. */
  enRelecture(c: Cours): boolean {
    return this.statutDe(c) === 'PUBLIE' && !!c.a_relire;
  }

  dateMaj(c: Cours): string {
    return c.updated_at ?? c.date_creation ?? '';
  }

  image(c: Cours): string | null {
    return urlStockage(c.image_couverture);
  }

  libelleNiveau(niveau: unknown): string {
    const valeur = typeof niveau === 'string' ? niveau : (niveau as { value?: string })?.value ?? '';
    return NIVEAUX[valeur] ?? valeur;
  }

  // ============== Droits (identiques à CoursPolicy) ==============

  peutModifier(c: Cours): boolean {
    return ['BROUILLON', 'REFUSE', 'PUBLIE'].includes(this.statutDe(c) ?? '');
  }

  peutSupprimer(c: Cours): boolean {
    return this.statutDe(c) === 'BROUILLON' && !c.date_publication;
  }

  /** L'encadreur archive uniquement un cours publié (identique à CoursPolicy). */
  peutArchiver(c: Cours): boolean {
    return this.statutDe(c) === 'PUBLIE';
  }

  // ============== Actions ==============

  modifier(c: Cours): void {
    if (this.statutDe(c) === 'PUBLIE') {
      const ok = confirm(
        'Ce cours est publié. Vos modifications seront visibles immédiatement par les apprenants, ' +
        'puis relues par l’administration. Continuer ?',
      );
      if (!ok) return;
    }
    this.router.navigate(['/encadreur/cours', c.id, 'modifier']);
  }

  apercu(c: Cours): void {
    this.router.navigate(['/encadreur/cours', c.id, 'apercu']);
  }

  supprimer(c: Cours): void {
    if (!confirm(`Supprimer définitivement le brouillon « ${c.titre} » et tout son contenu ?`)) return;

    this.actionEnCours.set(c.id);
    this.coursService
      .supprimerCours(c.id)
      .pipe(finalize(() => this.actionEnCours.set(null)))
      .subscribe({
        next: () => {
          this.cours.update((liste) => liste.filter((x) => x.id !== c.id));
          this.snackBar.open('Brouillon supprimé.', 'OK', { duration: 3000 });
        },
        error: (err) => this.snackBar.open(texteErreur(err), 'Fermer', { duration: 5000 }),
      });
  }

  archiver(c: Cours): void {
    const ok = confirm(
      `Archiver « ${c.titre} » ? Il ne sera plus proposé dans le catalogue, ` +
      'mais restera accessible aux apprenants déjà inscrits. Un cours archivé ne peut plus être modifié. ' +
      'Impossible s’il fait partie d’un parcours publié.',
    );
    if (!ok) return;

    this.actionEnCours.set(c.id);
    this.coursService
      .archiverCours(c.id)
      .pipe(finalize(() => this.actionEnCours.set(null)))
      .subscribe({
        next: (reponse) => {
          const misAJour: Cours | undefined = reponse?.data;
          this.cours.update((liste) =>
            liste.map((x) => (x.id === c.id ? misAJour ?? ({ ...x, statut: 'ARCHIVE' } as unknown as Cours) : x)),
          );
          this.snackBar.open('Cours archivé.', 'OK', { duration: 3000 });
        },
        error: (err) => this.snackBar.open(texteErreur(err), 'Fermer', { duration: 6000 }),
      });
  }
}
