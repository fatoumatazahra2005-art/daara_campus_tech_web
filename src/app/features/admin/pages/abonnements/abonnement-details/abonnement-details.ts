import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatIcon } from '@angular/material/icon';
import { finalize } from 'rxjs';

import { messageErreur as texteErreur } from '../../../../../core/interceptors/error.interceptor';
import { AbonnementAdminService } from '../../../../../core/services/abonnement-admin.service';
import {
  Abonnement, METHODES_PAIEMENT, PERIODICITES_LIBELLES, PaiementAbonnement, PeriodeAbonnement,
  STATUTS_ABONNEMENT, STATUTS_PAIEMENT, estSimule, nomApprenant, statutAbonnement,
} from '../../../../../core/models/abonnement.model';

@Component({
  selector: 'app-abonnement-details',
  standalone: true,
  imports: [DatePipe, DecimalPipe, RouterLink, MatIcon],
  templateUrl: './abonnement-details.html',
  styleUrl: './abonnement-details.css',
})
export class AbonnementDetails implements OnInit {
  private route = inject(ActivatedRoute);
  private service = inject(AbonnementAdminService);

  readonly statuts = STATUTS_ABONNEMENT;
  readonly statutsPaiement = STATUTS_PAIEMENT;
  readonly methodes = METHODES_PAIEMENT;
  readonly periodicites = PERIODICITES_LIBELLES;
  readonly estSimule = estSimule;

  abonnement = signal<Abonnement | null>(null);
  chargement = signal(true);
  erreur = signal('');

  statut = computed(() => statutAbonnement(this.abonnement()));
  nom = computed(() => (this.abonnement() ? nomApprenant(this.abonnement()!) : ''));

  /** Périodes de la plus récente à la plus ancienne. */
  periodes = computed<PeriodeAbonnement[]>(() =>
    [...(this.abonnement()?.periodes ?? [])].sort((a, b) => b.numero - a.numero),
  );

  /** Période qui contient aujourd'hui, sinon la plus récente. */
  periodeCourante = computed<PeriodeAbonnement | null>(
    () => this.periodeEnCours() ?? this.periodes()[0] ?? null,
  );

  /** Jours restants : uniquement si une période est réellement en cours. */
  joursRestants = computed<number | null>(() => {
    const p = this.periodeEnCours();
    if (!p) return null;
    const fin = new Date(p.date_fin.slice(0, 10) + 'T23:59:59').getTime();
    return Math.max(0, Math.ceil((fin - Date.now()) / 86_400_000));
  });
  private aujourdhui(): string {
    return new Date().toISOString().slice(0, 10);
  }

  /** Statut d'une période selon la date du jour. */
  statutPeriode(p: PeriodeAbonnement): 'A_VENIR' | 'EN_COURS' | 'TERMINEE' {
    const j = this.aujourdhui();
    const debut = p.date_debut.slice(0, 10);
    const fin = p.date_fin.slice(0, 10);
    if (j < debut) return 'A_VENIR';
    if (j > fin) return 'TERMINEE';
    return 'EN_COURS';
  }

  /** Période qui contient réellement aujourd'hui (null si aucune). */
  periodeEnCours = computed<PeriodeAbonnement | null>(() =>
    this.periodes().find((p) => this.statutPeriode(p) === 'EN_COURS') ?? null,
  );

  tousLesPaiements = computed<PaiementAbonnement[]>(() => this.periodes().flatMap((p) => p.paiements ?? []));

  totalPaye = computed(() =>
    this.tousLesPaiements().filter((p) => p.statut === 'VALIDE').reduce((t, p) => t + Number(p.montant || 0), 0),
  );

  contientSimulation = computed(() => this.tousLesPaiements().some((p) => estSimule(p)));

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!id) {
      this.erreur.set('Identifiant invalide.');
      this.chargement.set(false);
      return;
    }

    this.service
      .consulter(id)
      .pipe(finalize(() => this.chargement.set(false)))
      .subscribe({
        next: (a) => this.abonnement.set(a),
        error: (err) => this.erreur.set(texteErreur(err)),
      });
  }

  initiales(): string {
    const u = this.abonnement()?.apprenant?.utilisateur;
    return ((u?.prenom?.[0] ?? '') + (u?.nom?.[0] ?? '')).toUpperCase() || '?';
  }

  estCourante(p: PeriodeAbonnement): boolean {
    return this.periodeCourante()?.id === p.id;
  }
}
