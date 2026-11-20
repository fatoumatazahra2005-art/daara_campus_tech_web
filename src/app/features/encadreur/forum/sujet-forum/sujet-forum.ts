import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { MatIcon } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { finalize } from 'rxjs';

import { messageErreur as texteErreur } from '../../../../core/interceptors/error.interceptor';
import { ForumService } from '../../../../core/services/forum.service';
import { MessageForum, SujetForum } from '../../../../core/models/forum.model';

/** Discussion (encadreur) : lire, répondre, 👍 (interrupteur), signaler. */
@Component({
  selector: 'app-sujet-forum',
  standalone: true,
  imports: [DatePipe, FormsModule, RouterLink, MatIcon],
  templateUrl: './sujet-forum.html',
  styleUrl: './sujet-forum.css',
})
export class SujetForumComponent implements OnInit {
  private service = inject(ForumService);
  private route = inject(ActivatedRoute);
  private snack = inject(MatSnackBar);

  readonly motifs = [
    'Contenu inapproprié ou offensant',
    'Spam ou publicité',
    'Hors sujet',
    'Information fausse ou dangereuse',
    'Autre',
  ];

  sujetId = 0;
  sujet = signal<SujetForum | null>(null);
  messages = signal<MessageForum[]>([]);
  page = signal(1);
  dernierePage = signal(1);
  chargement = signal(true);
  chargementSuite = signal(false);
  erreur = signal('');

  reponse = '';
  envoi = signal(false);

  // Fenêtre de signalement
  aSignaler = signal<MessageForum | null>(null);
  motif = '';
  motifAutre = '';

  /** Id de la réponse la plus approuvée (au moins 1 vote), sinon null. */
  readonly meilleureReponse = computed(() => {
    const top = this.messages().reduce<MessageForum | null>(
      (best, m) => (m.nb_votes > (best?.nb_votes ?? 0) ? m : best),
      null,
    );
    return top?.id ?? null;
  });

  ngOnInit(): void {
    this.sujetId = Number(this.route.snapshot.paramMap.get('id'));
    this.charger();
  }

  charger(): void {
    this.chargement.set(true);
    this.erreur.set('');
    this.service
      .sujet(this.sujetId)
      .pipe(finalize(() => this.chargement.set(false)))
      .subscribe({
        next: (r) => {
          this.sujet.set(r.sujet);
          this.messages.set(r.messages.data);
          this.page.set(r.messages.meta?.current_page ?? 1);
          this.dernierePage.set(r.messages.meta?.last_page ?? 1);
        },
        error: (e: HttpErrorResponse) => this.erreur.set(texteErreur(e)),
      });
  }

  chargerSuite(): void {
    this.chargementSuite.set(true);
    this.service
      .sujet(this.sujetId, this.page() + 1)
      .pipe(finalize(() => this.chargementSuite.set(false)))
      .subscribe({
        next: (r) => {
          const deja = new Set(this.messages().map((m) => m.id));
          this.messages.update((l) => [...l, ...r.messages.data.filter((m) => !deja.has(m.id))]);
          this.page.set(r.messages.meta?.current_page ?? this.page());
          this.dernierePage.set(r.messages.meta?.last_page ?? this.dernierePage());
        },
        error: (e: HttpErrorResponse) => this.notifier(texteErreur(e)),
      });
  }

  repondre(): void {
    const texte = this.reponse.trim();
    if (!texte || this.envoi()) return;

    this.envoi.set(true);
    this.service
      .repondre(this.sujetId, texte)
      .pipe(finalize(() => this.envoi.set(false)))
      .subscribe({
        next: (m) => {
          this.reponse = '';
          // S'il reste des pages non chargées, la réponse apparaîtra en chargeant la suite.
          if (this.page() >= this.dernierePage()) this.messages.update((l) => [...l, m]);
          this.sujet.update((s) => (s ? { ...s, nb_messages: s.nb_messages + 1 } : s));
          this.notifier('Réponse publiée.');
        },
        error: (e: HttpErrorResponse) => this.notifier(texteErreur(e)),
      });
  }

  /** 👍 en interrupteur : vote si pas encore voté, retire le vote sinon. */
  voter(m: MessageForum): void {
    if (m.est_mon_message) return;

    const retirer = m.a_vote;
    const ecart = retirer ? -1 : 1;

    this.remplacer({ ...m, a_vote: !retirer, nb_votes: Math.max(0, m.nb_votes + ecart) });
    this.ajusterTotal(ecart);

    const appel = retirer ? this.service.retirerVote(m.id) : this.service.voter(m.id);
    appel.subscribe({
      next: (maj) => this.remplacer({ ...maj, a_vote: !retirer }),
      error: (e: HttpErrorResponse) => {
        if (e.status === 409) return; // déjà voté : l'état affiché est le bon
        this.remplacer(m);
        this.ajusterTotal(-ecart);
        this.notifier(texteErreur(e));
      },
    });
  }

  ouvrirSignalement(m: MessageForum): void {
    this.motif = '';
    this.motifAutre = '';
    this.aSignaler.set(m);
  }

  fermerSignalement(): void {
    this.aSignaler.set(null);
  }

  motifFinal(): string {
    return this.motif === 'Autre' ? this.motifAutre.trim() : this.motif;
  }

  envoyerSignalement(): void {
    const m = this.aSignaler();
    const motif = this.motifFinal();
    if (!m || !motif) return;

    this.service.signaler(m.id, motif).subscribe({
      next: (texte) => {
        this.fermerSignalement();
        this.notifier(texte);
      },
      error: (e: HttpErrorResponse) => this.notifier(texteErreur(e)),
    });
  }

  resoudre(): void {
    this.service.resoudre(this.sujetId).subscribe({
      next: (s) => {
        this.sujet.set(s);
        this.notifier('Discussion marquée comme résolue.');
      },
      error: (e: HttpErrorResponse) => this.notifier(texteErreur(e)),
    });
  }

  roleLibelle(role: string | null | undefined): string {
    return role === 'ENCADREUR' ? 'Encadreur' : role === 'ADMIN' ? 'Admin' : '';
  }

  initiales(nom: string | undefined): string {
    const mots = (nom ?? '?').trim().split(/\s+/);
    return ((mots[0]?.[0] ?? '?') + (mots.length > 1 ? mots[mots.length - 1][0] : '')).toUpperCase();
  }

  private remplacer(m: MessageForum): void {
    this.messages.update((l) => l.map((x) => (x.id === m.id ? m : x)));
  }

  private ajusterTotal(ecart: number): void {
    this.sujet.update((s) => (s ? { ...s, nb_votes: Math.max(0, (s.nb_votes ?? 0) + ecart) } : s));
  }

  private notifier(texte: string): void {
    this.snack.open(texte, 'OK', { duration: 3500 });
  }
}
