import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatIcon } from '@angular/material/icon';
import { Subject, debounceTime, finalize } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { messageErreur as texteErreur } from '../../../../../core/interceptors/error.interceptor';
import { AbonnementAdminService } from '../../../../../core/services/abonnement-admin.service';
import {
  Abonnement, PERIODICITES_LIBELLES, STATUTS_ABONNEMENT, StatutAbonnement, nomApprenant, statutAbonnement,
} from '../../../../../core/models/abonnement.model';

@Component({
  selector: 'app-abonnements-liste',
  standalone: true,
  imports: [DatePipe, DecimalPipe, FormsModule, RouterLink, MatIcon],
  templateUrl: './abonnements-liste.html',
  styleUrl: './abonnements-liste.css',
})
export class AbonnementsListe implements OnInit {
  private service = inject(AbonnementAdminService);

  readonly statuts = STATUTS_ABONNEMENT;
  readonly periodicites = PERIODICITES_LIBELLES;
  readonly statutDe = statutAbonnement;
  readonly nomApprenant = nomApprenant;

  abonnements = signal<Abonnement[]>([]);
  chargement = signal(true);
  erreur = signal('');

  page = signal(1);
  dernierePage = signal(1);
  total = signal(0);

  filtre = signal<StatutAbonnement | null>(null);
  recherche = signal('');
  private recherche$ = new Subject<void>();

  readonly onglets: { valeur: StatutAbonnement | null; libelle: string }[] = [
    { valeur: null, libelle: 'Tous' },
    { valeur: 'ACTIF', libelle: 'Actifs' },
    { valeur: 'ESSAI', libelle: 'Essai' },
    { valeur: 'EN_ATTENTE_PAIEMENT', libelle: 'En attente' },
    { valeur: 'SUSPENDU', libelle: 'Suspendus' },
    { valeur: 'RESILIE', libelle: 'Résiliés' },
    { valeur: 'EXPIRE', libelle: 'Expirés' },
  ];

  pages = computed(() => Array.from({ length: this.dernierePage() }, (_, i) => i + 1));

  constructor() {
    this.recherche$.pipe(debounceTime(400), takeUntilDestroyed()).subscribe(() => this.charger(1));
  }

  ngOnInit(): void {
    this.charger();
  }

  charger(page = 1): void {
    this.chargement.set(true);
    this.erreur.set('');
    this.service
      .lister({ page, statut: this.filtre(), recherche: this.recherche() })
      .pipe(finalize(() => this.chargement.set(false)))
      .subscribe({
        next: (r) => {
          this.abonnements.set(r.data ?? []);
          this.page.set(r.current_page ?? 1);
          this.dernierePage.set(r.last_page ?? 1);
          this.total.set(r.total ?? 0);
        },
        error: (err) => this.erreur.set(texteErreur(err)),
      });
  }

  choisirFiltre(s: StatutAbonnement | null): void {
    this.filtre.set(s);
    this.charger(1);
  }

  surRecherche(texte: string): void {
    this.recherche.set(texte);
    this.recherche$.next();
  }

  allerPage(p: number): void {
    if (p >= 1 && p <= this.dernierePage() && p !== this.page()) this.charger(p);
  }

  initiales(a: Abonnement): string {
    const u = a.apprenant?.utilisateur;
    return ((u?.prenom?.[0] ?? '') + (u?.nom?.[0] ?? '')).toUpperCase() || '?';
  }
}
