import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatIcon } from '@angular/material/icon';
import { finalize } from 'rxjs';

import { messageErreur as texteErreur } from '../../../../core/interceptors/error.interceptor';
import { AuthService } from '../../../../core/services/auth.service';
import { DashboardAdminService } from '../../../../core/services/dashboard-admin.service';
import { ValidationCoursService } from '../../../../core/services/validation-cours.service';
import { StatistiquesAdmin } from '../../../../core/models/dashboard-admin.model';
import { Cours } from '../../../../core/models/cours.model';

export interface Segment {
  libelle: string;
  valeur: number;
  couleur: string;
  pourcentage: number;
}

export interface Repartition {
  titre: string;
  icone: string;
  total: number;
  segments: Segment[];
  lien?: string;
}

/** Couleurs d'état de la charte Dara (toujours accompagnées d'un libellé). */
const C = {
  succes: '#1FA971',
  attente: '#F5A524',
  erreur: '#E5484D',
  neutre: '#8E8AA3',
  info: '#3B82F6',
  sombre: '#2B1A5E',
};

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [DatePipe, DecimalPipe, RouterLink, MatIcon],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class AdminDashboardComponent implements OnInit {
  private dashboardService = inject(DashboardAdminService);
  private validationService = inject(ValidationCoursService);
  private auth = inject(AuthService);

  stats = signal<StatistiquesAdmin | null>(null);
  chargement = signal(true);
  erreur = signal('');

  coursEnAttente = signal<Cours[]>([]);
  chargementAttente = signal(true);

  prenom = computed(() => (this.auth as any).utilisateur?.()?.prenom ?? '');

  salutation = computed(() => {
    const h = new Date().getHours();
    return h < 18 ? 'Bonjour' : 'Bonsoir';
  });

  revenus = computed(() => Number(this.stats()?.paiements.montant_total_valide ?? 0));

  /** Nombre total d'éléments qui demandent une action de l'admin. */
  aTraiter = computed(() => {
    const s = this.stats();
    if (!s) return 0;
    return s.cours.en_attente + s.paiements.en_attente;
  });

  repartitions = computed<Repartition[]>(() => {
    const s = this.stats();
    if (!s) return [];

    return [
      this.repartition('Cours par statut', 'menu_book', [
        ['Publiés', s.cours.publies, C.succes],
        ['En attente', s.cours.en_attente, C.attente],
        ['Refusés', s.cours.refuses, C.erreur],
        ['Brouillons', s.cours.brouillons, C.neutre],
        ['Archivés', s.cours.archives, C.sombre],
      ], '/admin/validation-cours'),

      this.repartition('Comptes utilisateurs', 'group', [
        ['Actifs', s.utilisateurs.actifs, C.succes],
        ['Bloqués', s.utilisateurs.bloques, C.erreur],
        ['Désactivés', s.utilisateurs.desactives, C.neutre],
      ], '/admin/utilisateurs'),

      this.repartition('Abonnements', 'card_membership', [
        ['Actifs', s.abonnements.actifs, C.succes],
        ['En attente de paiement', s.abonnements.en_attente, C.attente],
        ['Suspendus', s.abonnements.suspendus, C.erreur],
        ['Expirés', s.abonnements.expires, C.neutre],
      ]),

      this.repartition('Paiements', 'payments', [
        ['Validés', s.paiements.valides, C.succes],
        ['En attente', s.paiements.en_attente, C.attente],
        ['Échoués', s.paiements.echoues, C.erreur],
      ]),

      this.repartition('Parcours', 'route', [
        ['Publiés', s.parcours.publies, C.succes],
        ['Brouillons', s.parcours.brouillons, C.neutre],
        ['Archivés', s.parcours.archives, C.sombre],
      ]),
    ];
  });

  ngOnInit(): void {
    this.charger();
  }

  charger(): void {
    this.chargement.set(true);
    this.erreur.set('');

    this.dashboardService
      .statistiques()
      .pipe(finalize(() => this.chargement.set(false)))
      .subscribe({
        next: (s) => this.stats.set(s),
        error: (err) => this.erreur.set(texteErreur(err)),
      });

    // Les 5 cours en attente les plus anciens (premier soumis, premier examiné).
    this.chargementAttente.set(true);
    this.validationService
      .lister(1, 'EN_ATTENTE_VALIDATION')
      .pipe(finalize(() => this.chargementAttente.set(false)))
      .subscribe({
        next: (r) => this.coursEnAttente.set((r.data ?? []).slice(0, 5)),
        error: () => this.coursEnAttente.set([]),
      });
  }

  private repartition(
    titre: string,
    icone: string,
    lignes: [string, number, string][],
    lien?: string,
  ): Repartition {
    const total = lignes.reduce((t, [, v]) => t + (Number(v) || 0), 0);
    return {
      titre,
      icone,
      total,
      lien,
      segments: lignes.map(([libelle, valeur, couleur]) => ({
        libelle,
        valeur: Number(valeur) || 0,
        couleur,
        pourcentage: total ? Math.round(((Number(valeur) || 0) / total) * 100) : 0,
      })),
    };
  }

  nomAuteur(c: Cours): string {
    const a = c.auteur as any;
    if (!a) return '—';
    return a.nom ?? [a.utilisateur?.prenom, a.utilisateur?.nom].filter(Boolean).join(' ') ?? '—';
  }

  /** Nombre de jours depuis la soumission (dernière mise à jour). */
  joursAttente(c: Cours): number {
    const ref = c.updated_at ?? c.date_creation;
    if (!ref) return 0;
    return Math.max(0, Math.floor((Date.now() - new Date(ref).getTime()) / 86_400_000));
  }
}
