import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { MatIcon } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { finalize } from 'rxjs';

import { messageErreur as texteErreur } from '../../../core/interceptors/error.interceptor';
import { CorrectionService } from '../../../core/services/correction.service';
import { StatutRendu } from '../../../core/models/rendu.module';
import { RenduACorriger, VueCorrections } from '../../../core/models/Correction.model';

const STATUTS: Record<StatutRendu, { libelle: string; couleur: string; fond: string }> = {
  A_FAIRE: { libelle: 'À faire', couleur: '#5B4D86', fond: '#EFEDF4' },
  RENDU: { libelle: 'À corriger', couleur: '#2B5FC4', fond: '#E8F0FE' },
  A_REPRENDRE: { libelle: 'À reprendre', couleur: '#9A6400', fond: '#FFF6E0' },
  CORRIGE: { libelle: 'Validé', couleur: '#157A52', fond: '#E6F7F0' },
  EN_RETARD: { libelle: 'En retard', couleur: '#B42328', fond: '#FDECEC' },
};

@Component({
  selector: 'app-corrections',
  standalone: true,
  imports: [DatePipe, FormsModule, MatIcon],
  templateUrl: './corrections.html',
  styleUrl: './corrections.css',
})
export class CorrectionsComponent implements OnInit {
  private service = inject(CorrectionService);
  private snack = inject(MatSnackBar);

  readonly statuts = STATUTS;

  readonly onglets: { valeur: VueCorrections; libelle: string; icone: string }[] = [
    { valeur: 'a_corriger', libelle: 'À corriger', icone: 'rate_review' },
    { valeur: 'a_reprendre', libelle: 'En reprise', icone: 'replay' },
    { valeur: 'corriges', libelle: 'Validés', icone: 'task_alt' },
    { valeur: 'tous', libelle: 'Tous', icone: 'list' },
  ];

  vue = signal<VueCorrections>('a_corriger');
  rendus = signal<RenduACorriger[]>([]);
  compteurs = signal<Partial<Record<VueCorrections, number>>>({});
  chargement = signal(true);
  erreur = signal('');
  page = signal(1);
  dernierePage = signal(1);

  // Fenêtre de correction
  enCorrection = signal<RenduACorriger | null>(null);
  note: number | null = null;
  commentaire = '';
  erreurs = signal<Record<string, string>>({});
  envoi = signal(false);

  /** Aperçu du résultat selon la note saisie. */
  resultat = computed<'valide' | 'reprendre' | null>(() => {
    this.noteSignal();
    const r = this.enCorrection();
    if (!r || this.note === null || this.note === undefined || (this.note as unknown) === '') return null;
    return +this.note >= (r.projet?.note_minimale ?? 10) ? 'valide' : 'reprendre';
  });
  /** Signal technique pour recalculer l'aperçu quand la note change. */
  noteSignal = signal(0);

  ngOnInit(): void {
    this.charger();
  }

  charger(page = 1): void {
    this.chargement.set(true);
    this.erreur.set('');
    this.service
      .lister(this.vue(), page)
      .pipe(finalize(() => this.chargement.set(false)))
      .subscribe({
        next: (r) => {
          this.rendus.set(r.data);
          this.compteurs.set(r.compteurs);
          this.page.set(r.current_page ?? 1);
          this.dernierePage.set(r.last_page ?? 1);
        },
        error: (err) => this.erreur.set(texteErreur(err)),
      });
  }

  choisirVue(v: VueCorrections): void {
    this.vue.set(v);
    this.charger(1);
  }

  nomApprenant(r: RenduACorriger): string {
    return [r.apprenant?.prenom, r.apprenant?.nom].filter(Boolean).join(' ') || 'Apprenant';
  }

  // ============== Correction ==============

  ouvrir(r: RenduACorriger): void {
    this.note = null;
    this.commentaire = '';
    this.erreurs.set({});
    this.noteSignal.update((n) => n + 1);
    this.enCorrection.set(r);
  }

  fermer(): void {
    if (!this.envoi()) this.enCorrection.set(null);
  }

  surNote(): void {
    this.noteSignal.update((n) => n + 1);
    this.erreurs.update((e) => ({ ...e, note: '' }));
  }

  envoyer(): void {
    const r = this.enCorrection();
    if (!r) return;

    const e: Record<string, string> = {};
    const note = this.note === null ? NaN : +this.note;
    if (isNaN(note) || note < 0 || note > 20) e['note'] = 'Saisissez une note entre 0 et 20.';
    if (this.commentaire.trim().length < 10) e['commentaire'] = 'Au moins 10 caractères : expliquez ce qui est réussi et ce qui manque.';
    this.erreurs.set(e);
    if (Object.keys(e).length) return;

    this.envoi.set(true);
    this.service
      .corriger(r.id, note, this.commentaire.trim())
      .pipe(finalize(() => this.envoi.set(false)))
      .subscribe({
        next: (res) => {
          this.enCorrection.set(null);
          this.snack.open(res.message, 'OK', { duration: 4000 });
          this.charger(this.page());
        },
        error: (err: HttpErrorResponse) => {
          const champs = err.error?.errors as Record<string, string[]> | undefined;
          if (err.status === 422 && champs) {
            this.erreurs.set(Object.fromEntries(Object.entries(champs).map(([k, v]) => [k, v[0]])));
          } else {
            this.snack.open(texteErreur(err), 'Fermer', { duration: 6000 });
          }
        },
      });
  }
}
