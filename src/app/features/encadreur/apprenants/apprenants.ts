import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatIcon } from '@angular/material/icon';
import { Subject, debounceTime, finalize } from 'rxjs';

import { messageErreur as texteErreur } from '../../../core/interceptors/error.interceptor';
import { SuiviApprenantsService } from '../../../core/services/suivi-apprenants.service';
import {
  DetailInscription, InscriptionSuivie, ResumeCours, StatutInscription,
} from '../../../core/models/suivi-apprenants.model';

/** Suivi des apprenants inscrits aux cours de l'encadreur. */
@Component({
  selector: 'app-apprenants',
  standalone: true,
  imports: [DatePipe, DecimalPipe, FormsModule, MatIcon],
  templateUrl: './apprenants.html',
  styleUrl: './apprenants.css',
})
export class ApprenantsComponent implements OnInit {
  private service = inject(SuiviApprenantsService);
  private recherche$ = new Subject<string>();

  readonly statuts: Record<string, { libelle: string; couleur: string; fond: string }> = {
    EN_COURS: { libelle: 'En cours', couleur: '#6d3fc0', fond: '#ede4fb' },
    TERMINEE: { libelle: 'Terminé', couleur: '#0f5c3d', fond: '#e6f7f0' },
    ABANDONNEE: { libelle: 'Abandonné', couleur: '#6b6280', fond: '#f0eef5' },
  };

  resume = signal<ResumeCours[]>([]);
  inscriptions = signal<InscriptionSuivie[]>([]);
  chargement = signal(true);
  erreur = signal('');
  page = signal(1);
  dernierePage = signal(1);
  total = signal(0);

  coursId: number | null = null;
  statut: StatutInscription | null = null;
  recherche = '';

  detail = signal<DetailInscription | null>(null);
  chargementDetail = signal(false);

  constructor() {
    this.recherche$.pipe(debounceTime(400), takeUntilDestroyed()).subscribe(() => this.charger(1));
  }

  ngOnInit(): void {
    this.charger(1);
  }

  charger(page: number): void {
    this.chargement.set(true);
    this.erreur.set('');
    this.service
      .lister({ page, cours_id: this.coursId, statut: this.statut, recherche: this.recherche })
      .pipe(finalize(() => this.chargement.set(false)))
      .subscribe({
        next: (r) => {
          this.inscriptions.set(r.data);
          this.resume.set(r.resume ?? []);
          this.page.set(r.meta?.current_page ?? 1);
          this.dernierePage.set(r.meta?.last_page ?? 1);
          this.total.set(r.meta?.total ?? r.data.length);
        },
        error: (e: HttpErrorResponse) => this.erreur.set(texteErreur(e)),
      });
  }

  choisirCours(id: number | null): void {
    this.coursId = this.coursId === id ? null : id;
    this.charger(1);
  }

  surRecherche(): void {
    this.recherche$.next(this.recherche);
  }

  ouvrir(i: InscriptionSuivie): void {
    this.chargementDetail.set(true);
    this.detail.set({ ...i, chapitres: [] });
    this.service
      .detail(i.id)
      .pipe(finalize(() => this.chargementDetail.set(false)))
      .subscribe({
        next: (d) => this.detail.set(d),
        error: (e: HttpErrorResponse) => {
          this.detail.set(null);
          this.erreur.set(texteErreur(e));
        },
      });
  }

  fermer(): void {
    this.detail.set(null);
  }

  totalInscrits(): number {
    return this.resume().reduce((n, c) => n + c.inscrits, 0);
  }

  initiales(nom: string | undefined): string {
    const mots = (nom ?? '?').trim().split(/\s+/);
    return ((mots[0]?.[0] ?? '?') + (mots.length > 1 ? mots[mots.length - 1][0] : '')).toUpperCase();
  }
}
