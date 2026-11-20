import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIcon } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Observable, Subject, debounceTime, finalize } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { messageErreur as texteErreur } from '../../../../core/interceptors/error.interceptor';
import { ModerationService } from '../../../../core/services/moderation.service';
import { MessageMasque, Signalement, nomPersonne } from '../../../../core/models/moderation.model';
import { Confirmation } from '../../../../shared/confirmation/confirmation';
import { ForumAdmin } from './forum-admin/forum-admin';

type Onglet = 'SIGNALEMENTS' | 'MASQUES' | 'FORUM';
type FiltreTraite = 'A_TRAITER' | 'TRAITES' | 'TOUS';

type Action =
  | { type: 'masquer'; signalement: Signalement }
  | { type: 'ignorer'; signalement: Signalement }
  | { type: 'retablir'; message: MessageMasque };

@Component({
  selector: 'app-moderation',
  standalone: true,
  imports: [DatePipe, FormsModule, MatIcon, Confirmation, ForumAdmin],
  templateUrl: './moderation.html',
  styleUrl: './moderation.css',
})
export class ModerationComponent implements OnInit {
  private service = inject(ModerationService);
  private snack = inject(MatSnackBar);

  readonly nomPersonne = nomPersonne;

  onglet = signal<Onglet>('SIGNALEMENTS');
  filtreTraite = signal<FiltreTraite>('A_TRAITER');
  recherche = signal('');
  private recherche$ = new Subject<void>();

  signalements = signal<Signalement[]>([]);
  masques = signal<MessageMasque[]>([]);
  aTraiter = signal(0);

  chargement = signal(true);
  erreur = signal('');
  page = signal(1);
  dernierePage = signal(1);
  total = signal(0);

  action = signal<Action | null>(null);
  actionEnCours = signal(false);

  readonly filtres: { valeur: FiltreTraite; libelle: string }[] = [
    { valeur: 'A_TRAITER', libelle: 'À traiter' },
    { valeur: 'TRAITES', libelle: 'Traités' },
    { valeur: 'TOUS', libelle: 'Tous' },
  ];

  constructor() {
    this.recherche$.pipe(debounceTime(400), takeUntilDestroyed()).subscribe(() => this.charger(1));
  }

  ngOnInit(): void {
    this.charger();
    this.rafraichirCompteur();
  }

  // ============== Chargement ==============

  charger(page = 1): void {
    // L'onglet Forum charge ses propres données (composant app-forum-admin).
    if (this.onglet() === 'FORUM') return;

    this.chargement.set(true);
    this.erreur.set('');

    if (this.onglet() === 'SIGNALEMENTS') {
      const traite = this.filtreTraite() === 'TOUS' ? null : this.filtreTraite() === 'TRAITES';

      this.service
        .listerSignalements({ page, traite, recherche: this.recherche() })
        .pipe(finalize(() => this.chargement.set(false)))
        .subscribe({
          next: (r) => {
            this.signalements.set(r.data ?? []);
            this.majPagination(r);
          },
          error: (err) => this.erreur.set(texteErreur(err)),
        });
    } else {
      this.service
        .listerMasques({ page, recherche: this.recherche() })
        .pipe(finalize(() => this.chargement.set(false)))
        .subscribe({
          next: (r) => {
            this.masques.set(r.data ?? []);
            this.majPagination(r);
          },
          error: (err) => this.erreur.set(texteErreur(err)),
        });
    }
  }

  private majPagination(r: { current_page: number; last_page: number; total: number }): void {
    this.page.set(r.current_page ?? 1);
    this.dernierePage.set(r.last_page ?? 1);
    this.total.set(r.total ?? 0);
  }

  private rafraichirCompteur(): void {
    this.service.compterATraiter().subscribe({ next: (n) => this.aTraiter.set(n), error: () => undefined });
  }

  choisirOnglet(o: Onglet): void {
    if (o === this.onglet()) return;
    this.onglet.set(o);
    this.recherche.set('');
    if (o === 'FORUM') {
      this.rafraichirCompteur();
    } else {
      this.charger(1);
    }
  }

  choisirFiltre(f: FiltreTraite): void {
    this.filtreTraite.set(f);
    this.charger(1);
  }

  surRecherche(texte: string): void {
    this.recherche.set(texte);
    this.recherche$.next();
  }

  allerPage(p: number): void {
    if (p >= 1 && p <= this.dernierePage() && p !== this.page()) this.charger(p);
  }

  // ============== Affichage ==============

  masquePar(m: MessageMasque): string {
    const mp = m.masque_par ?? (m as any).masquePar;
    return mp ? nomPersonne(mp.utilisateur ?? mp) : '';
  }

  // ============== Actions ==============

  titreAction(a: Action): string {
    if (a.type === 'masquer') return 'Masquer ce message ?';
    if (a.type === 'ignorer') return 'Ignorer ce signalement ?';
    return 'Rétablir ce message ?';
  }

  messageAction(a: Action): string {
    if (a.type === 'masquer') {
      return `Le message de ${nomPersonne(a.signalement.message?.auteur)} ne sera plus visible sur le forum. Tous ses signalements seront clos.`;
    }
    if (a.type === 'ignorer') return 'Le message reste visible : le signalement est jugé non fondé et passe dans « Traités ».';
    return 'Le message redeviendra visible sur le forum.';
  }

  confirmer(): void {
    const a = this.action();
    if (!a) return;

    let requete: Observable<unknown>;
    let succes: string;

    if (a.type === 'masquer') {
      const id = a.signalement.message?.id;
      if (!id) return;
      requete = this.service.masquerMessage(id);
      succes = 'Message masqué et signalements clos.';
    } else if (a.type === 'ignorer') {
      requete = this.service.traiterSignalement(a.signalement.id);
      succes = 'Signalement ignoré.';
    } else {
      requete = this.service.demasquerMessage(a.message.id);
      succes = 'Message rétabli.';
    }

    this.actionEnCours.set(true);
    requete.pipe(finalize(() => this.actionEnCours.set(false))).subscribe({
      next: () => {
        this.action.set(null);
        this.snack.open(succes, 'OK', { duration: 3000 });
        this.charger(this.page());
        this.rafraichirCompteur();
      },
      error: (err) => {
        this.action.set(null);
        this.snack.open(texteErreur(err), 'Fermer', { duration: 6000 });
      },
    });
  }
}
