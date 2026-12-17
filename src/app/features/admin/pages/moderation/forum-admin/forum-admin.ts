import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIcon } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Subject, Observable, debounceTime, finalize } from 'rxjs';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { messageErreur as texteErreur } from '../../../../../core/interceptors/error.interceptor';

import { ModerationService } from '../../../../../core/services/moderation.service';
import { ForumService } from '../../../../../core/services/forum.service';

import {
  MessageAdmin,
  ROLES_FORUM,
  SujetAdmin,
  nomPersonne,
} from '../../../../../core/models/moderation.model';

import {
  TechnologieForum,
  MessageForum,
} from '../../../../../core/models/forum.model';

import { Confirmation } from '../../../../../shared/confirmation/confirmation';

@Component({
  selector: 'app-forum-admin',
  standalone: true,
  imports: [DatePipe, FormsModule, MatIcon, Confirmation],
  templateUrl: './forum-admin.html',
  styleUrl: './forum-admin.css',
})
export class ForumAdmin implements OnInit {
  private moderation = inject(ModerationService);
  private forum = inject(ForumService);
  private snack = inject(MatSnackBar);

  readonly roles = ROLES_FORUM;
  readonly nomPersonne = nomPersonne;

  // =====================================================
  // LISTE DES SUJETS
  // =====================================================

  sujets = signal<SujetAdmin[]>([]);
  chargement = signal(true);
  erreur = signal('');

  page = signal(1);
  dernierePage = signal(1);
  total = signal(0);

  recherche = signal('');
  avecSignalements = signal(false);

  private recherche$ = new Subject<void>();

  // =====================================================
  // FIL D'UN SUJET
  // =====================================================

  sujet = signal<SujetAdmin | null>(null);
  messages = signal<MessageAdmin[]>([]);
  chargementFil = signal(false);

  // =====================================================
  // CRÉATION D'UN SUJET
  // =====================================================

  afficherCreation = signal(false);
  technologies = signal<TechnologieForum[]>([]);
  chargementTechnologies = signal(false);
  publicationEnCours = signal(false);

  nouveauTitre = signal('');
  nouveauContenu = signal('');
  nouvelleTechnologieId = signal<number | null>(null);

  // =====================================================
  // RÉPONSE À UN SUJET
  // =====================================================

  reponse = signal('');
  reponseEnCours = signal(false);

  // =====================================================
  // VOTES
  // =====================================================

  votes = signal<Record<number, { nb_votes: number; a_vote: boolean }>>({});

  // =====================================================
  // SIGNALEMENT
  // =====================================================

  messageASignaler = signal<MessageAdmin | null>(null);
  motifSignalement = signal('');
  signalementEnCours = signal(false);

  // =====================================================
  // MODÉRATION
  // =====================================================

  aConfirmer = signal<{
    message: MessageAdmin;
    masquer: boolean;
  } | null>(null);

  actionEnCours = signal(false);

  constructor() {
    this.recherche$
      .pipe(debounceTime(400), takeUntilDestroyed())
      .subscribe(() => this.charger(1));
  }

  ngOnInit(): void {
    this.charger();
    this.chargerTechnologies();
  }

  meilleureReponse = computed(() => {
    const visibles = this.messages().filter(
      (m) => !m.est_masque && this.nombreVotes(m) > 0,
    );

    if (visibles.length === 0) return null;

    return visibles.reduce((meilleur, actuel) =>
      this.nombreVotes(actuel) > this.nombreVotes(meilleur)
        ? actuel
        : meilleur,
    );
  });

  // =====================================================
  // LISTE DES SUJETS
  // =====================================================

  charger(page = 1): void {
    this.chargement.set(true);
    this.erreur.set('');

    this.moderation
      .listerSujets({
        page,
        recherche: this.recherche(),
        avecSignalements: this.avecSignalements(),
      })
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

  // =====================================================
  // TECHNOLOGIES
  // =====================================================

  chargerTechnologies(): void {
    this.chargementTechnologies.set(true);

    this.forum
      .technologies()
      .pipe(finalize(() => this.chargementTechnologies.set(false)))
      .subscribe({
        next: (liste) => this.technologies.set(liste),
        error: (err) => {
          this.snack.open(
            texteErreur(err),
            'Fermer',
            { duration: 5000 },
          );
        },
      });
  }

  // =====================================================
  // OUVRIR / FERMER LA CRÉATION
  // =====================================================

  ouvrirCreation(): void {
    this.afficherCreation.set(true);
    this.nouveauTitre.set('');
    this.nouveauContenu.set('');
    this.nouvelleTechnologieId.set(null);
  }

  fermerCreation(): void {
    this.afficherCreation.set(false);
  }

  // =====================================================
  // CRÉER UN SUJET
  // =====================================================


  publierSujet(): void {
    const titre = this.nouveauTitre().trim();
    const contenu = this.nouveauContenu().trim();
    const technologieId = this.nouvelleTechnologieId();

    // 1. Vérifier que tous les champs sont remplis.
    if (!titre || !contenu || !technologieId) {
      this.snack.open(
        'Veuillez remplir tous les champs.',
        'Fermer',
        { duration: 4000 },
      );
      return;
    }

    // 2. Vérifier la longueur du titre.
    if (titre.length < 10 || titre.length > 200) {
      this.snack.open(
        'Le titre doit contenir entre 10 et 200 caractères.',
        'Fermer',
        { duration: 4000 },
      );
      return;
    }

    // 3. Vérifier la longueur du contenu.
    if (contenu.length < 20 || contenu.length > 10000) {
      this.snack.open(
        'Le contenu doit contenir entre 20 et 10 000 caractères.',
        'Fermer',
        { duration: 4000 },
      );
      return;
    }

    // 4. Publier le sujet.
    this.publicationEnCours.set(true);

    this.forum
      .creerSujet({
        titre,
        contenu,
        technologie_id: technologieId,
      })
      .pipe(finalize(() => this.publicationEnCours.set(false)))
      .subscribe({
        next: () => {
          this.afficherCreation.set(false);

          this.snack.open(
            'Sujet publié avec succès.',
            'OK',
            { duration: 3000 },
          );

          this.charger(1);
        },
        error: (err) => {
          this.snack.open(
            texteErreur(err),
            'Fermer',
            { duration: 6000 },
          );
        },
      });
  }


  // =====================================================
  // OUVRIR UN SUJET
  // =====================================================

  ouvrir(s: SujetAdmin): void {
    this.sujet.set(s);
    this.messages.set([]);
    this.reponse.set('');
    this.votes.set({});

    this.chargerFil(s.id);

    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    });
  }

  private chargerFil(id: number): void {
    this.chargementFil.set(true);

    this.moderation
      .consulterSujet(id)
      .pipe(finalize(() => this.chargementFil.set(false)))
      .subscribe({
        next: (r) => {
          this.sujet.set(r.sujet);
          this.messages.set(r.messages);
        },
        error: (err) => {
          this.snack.open(
            texteErreur(err),
            'Fermer',
            { duration: 6000 },
          );
        },
      });
  }

  fermerFil(): void {
    this.sujet.set(null);
    this.charger(this.page());
  }

  // =====================================================
  // RÉPONDRE À UN SUJET
  // =====================================================

  envoyerReponse(): void {
    const s = this.sujet();
    const contenu = this.reponse().trim();

    if (!s || !contenu) {
      this.snack.open(
        'Saisissez votre réponse.',
        'Fermer',
        { duration: 3000 },
      );
      return;
    }

    this.reponseEnCours.set(true);

    this.forum
      .repondre(s.id, contenu)
      .pipe(finalize(() => this.reponseEnCours.set(false)))
      .subscribe({
        next: () => {
          this.reponse.set('');

          this.snack.open(
            'Votre réponse a été publiée.',
            'OK',
            { duration: 3000 },
          );

          this.chargerFil(s.id);
        },
        error: (err) => {
          this.snack.open(
            texteErreur(err),
            'Fermer',
            { duration: 6000 },
          );
        },
      });
  }

  // =====================================================
  // VOTER / RETIRER UN VOTE
  // =====================================================

  voterMessage(message: MessageAdmin): void {
    const voteActuel = this.votes()[message.id];

    if (message.est_masque || message.est_mon_message) {
      return;
    }

    const aVoteAvant = voteActuel?.a_vote ?? message.a_vote;

    const requete: Observable<MessageForum> = aVoteAvant
      ? this.forum.retirerVote(message.id)
      : this.forum.voter(message.id);

    requete.subscribe({
      next: (r) => {
        this.votes.update((liste) => ({
          ...liste,
          [message.id]: {
            nb_votes: r.nb_votes,
            a_vote: r.a_vote,
          },
        }));

        this.messages.update((liste) =>
          liste.map((m) =>
            m.id === message.id
              ? { ...m, nb_votes: r.nb_votes, a_vote: r.a_vote }
              : m,
          ),
        );
      },
      error: (err) => {
        this.snack.open(texteErreur(err), 'Fermer', {
          duration: 5000,
        });
      },
    });
  }

  nombreVotes(message: MessageAdmin): number {
    return this.votes()[message.id]?.nb_votes ?? message.nb_votes;
  }

  aVote(message: MessageAdmin): boolean {
    return this.votes()[message.id]?.a_vote ?? message.a_vote;
  }



  // =====================================================
  // SIGNALER UN MESSAGE
  // =====================================================

  ouvrirSignalement(message: MessageAdmin): void {
    this.messageASignaler.set(message);
    this.motifSignalement.set('');
  }

  fermerSignalement(): void {
    this.messageASignaler.set(null);
    this.motifSignalement.set('');
  }

  envoyerSignalement(): void {
    const message = this.messageASignaler();
    const motif = this.motifSignalement().trim();

    if (!message || !motif) {
      this.snack.open(
        'Veuillez préciser le motif du signalement.',
        'Fermer',
        { duration: 4000 },
      );
      return;
    }

    this.signalementEnCours.set(true);

    this.forum
      .signaler(message.id, motif)
      .pipe(finalize(() => this.signalementEnCours.set(false)))
      .subscribe({
        next: (messageRetour) => {
          this.fermerSignalement();

          this.snack.open(
            messageRetour || 'Signalement envoyé.',
            'OK',
            { duration: 3000 },
          );

          const s = this.sujet();
          if (s) {
            this.chargerFil(s.id);
          }
        },
        error: (err) => {
          this.snack.open(
            texteErreur(err),
            'Fermer',
            { duration: 6000 },
          );
        },
      });
  }

  // =====================================================
  // MASQUER / RÉTABLIR UN MESSAGE
  // =====================================================

  confirmer(): void {
    const c = this.aConfirmer();
    const s = this.sujet();

    if (!c || !s) return;

    const requete: Observable<unknown> = c.masquer
      ? this.moderation.masquerMessage(c.message.id)
      : this.moderation.demasquerMessage(c.message.id);

    this.actionEnCours.set(true);

    requete
      .pipe(finalize(() => this.actionEnCours.set(false)))
      .subscribe({
        next: () => {
          this.aConfirmer.set(null);

          this.snack.open(
            c.masquer
              ? 'Message masqué.'
              : 'Message rétabli.',
            'OK',
            { duration: 3000 },
          );

          this.chargerFil(s.id);
        },
        error: (err) => {
          this.aConfirmer.set(null);

          this.snack.open(
            texteErreur(err),
            'Fermer',
            { duration: 6000 },
          );
        },
      });
  }
}
