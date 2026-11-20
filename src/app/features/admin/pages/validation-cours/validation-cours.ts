import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatIcon } from '@angular/material/icon';
import { Subject, debounceTime, finalize } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { messageErreur as texteErreur } from '../../../../core/interceptors/error.interceptor';
import { Cours, STATUTS_COURS, StatutCours } from '../../../../core/models/cours.model';
import { ValidationCoursService } from '../../../../core/services/validation-cours.service';
import { urlStockage } from '../../../../core/utils/url-stockage';
import { LogoTechnologieComponent } from '../../../../shared/components/logo-technologie/logo-technologie';

/** A_RELIRE = revalidation : cours déjà publié, modifié par son encadreur, en attente de décision (règle 1). */
type Filtre = 'TOUS' | 'A_RELIRE' | Exclude<StatutCours, 'BROUILLON'>;

const NIVEAUX: Record<string, string> = {
  DEBUTANT: 'Débutant',
  INTERMEDIAIRE: 'Intermédiaire',
  AVANCE: 'Avancé',
};

@Component({
  selector: 'app-validation-cours',
  standalone: true,
  imports: [DatePipe, FormsModule, RouterLink, MatIcon, LogoTechnologieComponent],
  templateUrl: './validation-cours.html',
  styleUrl: './validation-cours.css',
})
export class ValidationCours implements OnInit {
  private service = inject(ValidationCoursService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  readonly statuts = STATUTS_COURS;

  readonly cours = signal<Cours[]>([]);
  readonly chargement = signal(false);
  readonly erreur = signal('');

  readonly pageActuelle = signal(1);
  readonly dernierePage = signal(1);
  readonly totalCours = signal(0);

  readonly filtre = signal<Filtre>('EN_ATTENTE_VALIDATION');
  readonly recherche = signal('');
  private readonly recherche$ = new Subject<string>();

  readonly onglets: { valeur: Filtre; libelle: string; icone: string }[] = [
    { valeur: 'EN_ATTENTE_VALIDATION', libelle: 'En attente', icone: 'hourglass_top' },
    { valeur: 'A_RELIRE', libelle: 'Revalidations', icone: 'edit_note' },
    { valeur: 'PUBLIE', libelle: 'Publiés', icone: 'check_circle' },
    { valeur: 'REFUSE', libelle: 'Refusés', icone: 'cancel' },
    { valeur: 'ARCHIVE', libelle: 'Archivés', icone: 'inventory_2' },
    { valeur: 'TOUS', libelle: 'Tous', icone: 'list' },
  ];

  readonly pages = computed(() => Array.from({ length: this.dernierePage() }, (_, i) => i + 1));

  constructor() {
    this.recherche$
      .pipe(debounceTime(400), takeUntilDestroyed())
      .subscribe(() => this.chargerCours(1));
  }

  ngOnInit(): void {
    const statut = this.route.snapshot.queryParamMap.get('statut') as Filtre | null;
    if (statut && this.onglets.some((o) => o.valeur === statut)) {
      this.filtre.set(statut);
    }
    this.chargerCours();
  }

  chargerCours(page = 1): void {
    this.chargement.set(true);
    this.erreur.set('');

    // Règle 1 : un cours publié modifié repasse EN_ATTENTE_VALIDATION avec a_relire = true.
    const aRelire = this.filtre() === 'A_RELIRE';
    const statut = this.filtre() === 'TOUS' ? null : aRelire ? 'EN_ATTENTE_VALIDATION' : this.filtre();

    this.service
      .lister(page, statut, this.recherche(), aRelire)
      .pipe(finalize(() => this.chargement.set(false)))
      .subscribe({
        next: (reponse) => {
          this.cours.set(reponse.data ?? []);
          this.pageActuelle.set(reponse.current_page ?? 1);
          this.dernierePage.set(reponse.last_page ?? 1);
          this.totalCours.set(reponse.total ?? reponse.data?.length ?? 0);
        },
        error: (err) => this.erreur.set(texteErreur(err)),
      });
  }

  choisirFiltre(filtre: Filtre): void {
    if (filtre === this.filtre()) return;
    this.filtre.set(filtre);
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { statut: filtre === 'EN_ATTENTE_VALIDATION' ? null : filtre },
      replaceUrl: true,
    });
    this.chargerCours(1);
  }

  surRecherche(texte: string): void {
    this.recherche.set(texte);
    this.recherche$.next(texte);
  }

  allerPage(page: number): void {
    if (page < 1 || page > this.dernierePage() || page === this.pageActuelle()) return;
    this.chargerCours(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // ============== Affichage ==============

  statutDe(c: Cours): StatutCours | null {
    const brut = c.statut as unknown;
    const valeur = typeof brut === 'string' ? brut : (brut as { value?: string })?.value;
    return valeur && valeur in STATUTS_COURS ? (valeur as StatutCours) : null;
  }

  image(c: Cours): string | null {
    return urlStockage(c.image_couverture);
  }

  libelleNiveau(niveau: unknown): string {
    const valeur =
      typeof niveau === 'string' ? niveau : ((niveau as { value?: string })?.value ?? '');
    return NIVEAUX[valeur] ?? valeur;
  }

  nomAuteur(c: Cours): string {
    const auteur = c.auteur as any;
    if (auteur?.nom && !auteur?.utilisateur) return auteur.nom;
    const u = auteur?.utilisateur ?? auteur;
    return [u?.prenom, u?.nom].filter(Boolean).join(' ') || '—';
  }

  /**
   * Date affichée :
   * - cours à relire (revalidation) : date de la dernière modification par l'encadreur ;
   * - sinon : dernière mise à jour (soumission, validation…).
   */
  dateReference(c: Cours): string | null {
    if (c.a_relire && c.modifie_le) return c.modifie_le;
    return c.updated_at ?? c.date_creation ?? null;
  }

  libelleDate(): string {
    if (this.filtre() === 'A_RELIRE') return 'Modifié le';
    return this.filtre() === 'EN_ATTENTE_VALIDATION' ? 'Soumis ou modifié le' : 'Mis à jour le';
  }
}
