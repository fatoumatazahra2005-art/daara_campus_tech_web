import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatIcon } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Subject, debounceTime, finalize } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { messageErreur as texteErreur } from '../../../../core/interceptors/error.interceptor';
import { RenduAdminService } from '../../../../core/services/rendu-admin.service';
import {
  RenduAdmin,
  STATUTS_RENDU,
  SuggestionCorrecteur,
  VueRendus,
} from '../../../../core/models/rendu.module';

@Component({
  selector: 'app-rendus',
  standalone: true,
  imports: [DatePipe, FormsModule, RouterLink, MatIcon],
  templateUrl: './rendus.html',
  styleUrl: './rendus.css',
})
export class RendusComponent implements OnInit {
  private service = inject(RenduAdminService);
  private snack = inject(MatSnackBar);

  readonly statuts = STATUTS_RENDU;

  readonly onglets: { valeur: VueRendus; libelle: string; icone: string }[] = [
    { valeur: 'a_affecter', libelle: 'À affecter', icone: 'person_add' },
    { valeur: 'en_correction', libelle: 'En correction', icone: 'rate_review' },
    { valeur: 'a_reprendre', libelle: 'À reprendre', icone: 'replay' },
    { valeur: 'en_retard', libelle: 'En retard', icone: 'alarm' },
    { valeur: 'corriges', libelle: 'Corrigés', icone: 'task_alt' },
    { valeur: 'a_faire', libelle: 'À faire', icone: 'pending' },
    { valeur: 'tous', libelle: 'Tous', icone: 'list' },
  ];

  rendus = signal<RenduAdmin[]>([]);
  compteurs = signal<Partial<Record<VueRendus, number>>>({});
  chargement = signal(true);
  erreur = signal('');
  page = signal(1);
  dernierePage = signal(1);
  total = signal(0);

  vue = signal<VueRendus>('a_affecter');
  recherche = signal('');
  private recherche$ = new Subject<void>();

  // Affectation
  renduAffecte = signal<RenduAdmin | null>(null);
  suggestions = signal<SuggestionCorrecteur[]>([]);
  chargementSuggestions = signal(false);
  choix = signal<number | null>(null);
  affectationEnCours = signal(false);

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
      .lister({ page, vue: this.vue(), recherche: this.recherche() })
      .pipe(finalize(() => this.chargement.set(false)))
      .subscribe({
        next: (r) => {
          this.rendus.set(r.data);
          this.compteurs.set(r.compteurs);
          this.page.set(r.current_page ?? 1);
          this.dernierePage.set(r.last_page ?? 1);
          this.total.set(r.total ?? 0);
        },
        error: (err) => this.erreur.set(texteErreur(err)),
      });
  }

  choisirVue(v: VueRendus): void {
    this.vue.set(v);
    this.charger(1);
  }

  surRecherche(texte: string): void {
    this.recherche.set(texte);
    this.recherche$.next();
  }

  nomApprenant(r: RenduAdmin): string {
    return [r.apprenant?.prenom, r.apprenant?.nom].filter(Boolean).join(' ') || '—';
  }

  peutAffecter(r: RenduAdmin): boolean {
    return r.statut === 'RENDU' || r.statut === 'A_REPRENDRE';
  }

  // ============== Affectation (RG35) ==============

  ouvrirAffectation(r: RenduAdmin): void {
    this.renduAffecte.set(r);
    this.suggestions.set([]);
    this.choix.set(r.correcteur?.id ?? null);
    this.chargementSuggestions.set(true);

    this.service
      .suggestions(r.id)
      .pipe(finalize(() => this.chargementSuggestions.set(false)))
      .subscribe({
        next: (liste) => {
          this.suggestions.set(liste);
          // Pré-sélection : la première suggestion (la plus pertinente) si aucun correcteur.
          if (this.choix() === null && liste.length) this.choix.set(liste[0].id);
        },
        error: (err) => this.snack.open(texteErreur(err), 'Fermer', { duration: 6000 }),
      });
  }

  fermerAffectation(): void {
    if (!this.affectationEnCours()) this.renduAffecte.set(null);
  }

  confirmerAffectation(): void {
    const r = this.renduAffecte();
    const id = this.choix();
    if (!r || id === null) return;

    this.affectationEnCours.set(true);
    this.service
      .affecter(r.id, id)
      .pipe(finalize(() => this.affectationEnCours.set(false)))
      .subscribe({
        next: (maj) => {
          this.renduAffecte.set(null);
          this.snack.open(`Rendu affecté à ${maj.correcteur?.nom ?? 'l’encadreur'}.`, 'OK', { duration: 3500 });
          this.charger(this.page());
        },
        error: (err) => this.snack.open(texteErreur(err), 'Fermer', { duration: 6000 }),
      });
  }
}
