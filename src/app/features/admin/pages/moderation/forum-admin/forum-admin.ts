import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIcon } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Observable, Subject, debounceTime, finalize } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { messageErreur as texteErreur } from '../../../../../core/interceptors/error.interceptor';
import { ModerationService } from '../../../../../core/services/moderation.service';
import { MessageAdmin, ROLES_FORUM, SujetAdmin, nomPersonne } from '../../../../../core/models/moderation.model';
import { Confirmation } from '../../../../../shared/confirmation/confirmation';

@Component({
  selector: 'app-forum-admin',
  standalone: true,
  imports: [DatePipe, FormsModule, MatIcon, Confirmation],
  templateUrl: './forum-admin.html',
  styleUrl: './forum-admin.css',
})
export class ForumAdmin implements OnInit {
  private service = inject(ModerationService);
  private snack = inject(MatSnackBar);

  readonly roles = ROLES_FORUM;
  readonly nomPersonne = nomPersonne;

  // Liste
  sujets = signal<SujetAdmin[]>([]);
  chargement = signal(true);
  erreur = signal('');
  page = signal(1);
  dernierePage = signal(1);
  total = signal(0);
  recherche = signal('');
  avecSignalements = signal(false);
  private recherche$ = new Subject<void>();

  // Fil d'un sujet
  sujet = signal<SujetAdmin | null>(null);
  messages = signal<MessageAdmin[]>([]);
  chargementFil = signal(false);

  // Masquer / rétablir
  aConfirmer = signal<{ message: MessageAdmin; masquer: boolean } | null>(null);
  actionEnCours = signal(false);

  constructor() {
    this.recherche$.pipe(debounceTime(400), takeUntilDestroyed()).subscribe(() => this.charger(1));
  }

  ngOnInit(): void {
    this.charger();
  }

  // ============== Liste des sujets ==============

  charger(page = 1): void {
    this.chargement.set(true);
    this.erreur.set('');
    this.service
      .listerSujets({ page, recherche: this.recherche(), avecSignalements: this.avecSignalements() })
      .pipe(finalize(() => this.chargement.set(false)))
      .subscribe({
        next: (r) => {
          this.sujets.set(r.data ?? []);
          this.page.set(r.current_page ?? 1);
          this.dernierePage.set(r.last_page ?? 1);
          this.total.set(r.total ?? 0);
        },
        error: (err) => this.erreur.set(texteErreur(err)),
      });
  }

  surRecherche(texte: string): void {
    this.recherche.set(texte);
    this.recherche$.next();
  }

  basculerSignales(): void {
    this.avecSignalements.update((v) => !v);
    this.charger(1);
  }

  // ============== Fil ==============

  ouvrir(s: SujetAdmin): void {
    this.sujet.set(s);
    this.messages.set([]);
    this.chargerFil(s.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  private chargerFil(id: number): void {
    this.chargementFil.set(true);
    this.service
      .consulterSujet(id)
      .pipe(finalize(() => this.chargementFil.set(false)))
      .subscribe({
        next: (r) => {
          this.sujet.set(r.sujet);
          this.messages.set(r.messages);
        },
        error: (err) => this.snack.open(texteErreur(err), 'Fermer', { duration: 6000 }),
      });
  }

  fermerFil(): void {
    this.sujet.set(null);
    this.charger(this.page()); // compteurs à jour
  }

  // ============== Masquer / rétablir ==============

  confirmer(): void {
    const c = this.aConfirmer();
    const s = this.sujet();
    if (!c || !s) return;

    const requete: Observable<unknown> = c.masquer
      ? this.service.masquerMessage(c.message.id)
      : this.service.demasquerMessage(c.message.id);

    this.actionEnCours.set(true);
    requete.pipe(finalize(() => this.actionEnCours.set(false))).subscribe({
      next: () => {
        this.aConfirmer.set(null);
        this.snack.open(c.masquer ? 'Message masqué.' : 'Message rétabli.', 'OK', { duration: 3000 });
        this.chargerFil(s.id);
      },
      error: (err) => {
        this.aConfirmer.set(null);
        this.snack.open(texteErreur(err), 'Fermer', { duration: 6000 });
      },
    });
  }
}
