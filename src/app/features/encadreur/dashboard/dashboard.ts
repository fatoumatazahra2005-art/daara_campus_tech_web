import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatIcon } from '@angular/material/icon';

import { messageErreur } from '../../../core/interceptors/error.interceptor';
import { Cours, STATUTS_COURS, StatutCours } from '../../../core/models/cours.model';
import { AuthService } from '../../../core/services/auth.service';
import { CoursService } from '../../../core/services/cours';

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, MatIcon, DatePipe],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class Dashboard {
  private coursService = inject(CoursService);
  private auth = inject(AuthService);

  /** Libellés, couleurs et icônes des statuts (utilisés dans le HTML). */
  readonly statuts = STATUTS_COURS;

  readonly prenom = computed(() => this.auth.utilisateur()?.prenom ?? '');

  readonly cours = signal<Cours[]>([]);
  readonly chargement = signal(true);
  readonly erreur = signal('');

  /** Nombre de cours par statut. */
  readonly compteurs = computed(() => {
    const c: Record<StatutCours, number> = {
      BROUILLON: 0,
      EN_ATTENTE_VALIDATION: 0,
      PUBLIE: 0,
      REFUSE: 0,
      ARCHIVE: 0,
    };
    for (const cours of this.cours()) {
      const statut = this.statutDe(cours);
      if (statut) c[statut]++;
    }
    return c;
  });

  /** Les 4 cartes de compteurs affichées en haut. */
  readonly cartes = computed(() => {
    const c = this.compteurs();
    return [
      { statut: 'BROUILLON' as const, valeur: c.BROUILLON, couleur: 'text-dara-primary' },
      { statut: 'EN_ATTENTE_VALIDATION' as const, valeur: c.EN_ATTENTE_VALIDATION, couleur: 'text-dara-warning' },
      { statut: 'PUBLIE' as const, valeur: c.PUBLIE, couleur: 'text-dara-success' },
      { statut: 'REFUSE' as const, valeur: c.REFUSE, couleur: 'text-dara-error' },
    ];
  });

  /** Cours refusés : à corriger en priorité (le motif est affiché). */
  readonly refuses = computed(() => this.cours().filter((c) => this.statutDe(c) === 'REFUSE'));

  /** Cours publiés modifiés, en attente de relecture par l'administration. */
  readonly enRelecture = computed(() =>
    this.cours().filter((c) => this.statutDe(c) === 'PUBLIE' && !!c.a_relire).length,
  );

  /** Les 6 derniers cours modifiés. */
  readonly derniers = computed(() =>
    [...this.cours()]
      .sort((a, b) => this.dateMaj(b).localeCompare(this.dateMaj(a)))
      .slice(0, 6),
  );

  constructor() {
    this.charger();
  }

  /** Charge les cours de l'encadreur connecté. */
  charger(): void {
    this.chargement.set(true);
    this.erreur.set('');

    this.coursService.getCours().subscribe({
      next: (reponse) => {
        this.cours.set(reponse?.data ?? []);
        this.chargement.set(false);
      },
      error: (err) => {
        this.erreur.set(messageErreur(err));
        this.chargement.set(false);
      },
    });
  }

  /**
   * Statut du cours : l'API l'envoie en texte (« PUBLIE »),
   * l'ancien format était un objet ({ value: 'PUBLIE' }). Les deux sont acceptés.
   */
  statutDe(c: Cours): StatutCours | null {
    const brut = c.statut as unknown;
    const valeur = typeof brut === 'string' ? brut : (brut as { value?: string } | null)?.value;
    return valeur && valeur in STATUTS_COURS ? (valeur as StatutCours) : null;
  }

  /** Date de dernière modification (updated_at, sinon date de création). */
  dateMaj(c: Cours): string {
    return c.updated_at ?? c.date_creation ?? '';
  }
}
