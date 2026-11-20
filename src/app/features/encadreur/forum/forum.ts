import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatIcon } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Subject, debounceTime, finalize } from 'rxjs';

import { messageErreur as texteErreur } from '../../../core/interceptors/error.interceptor';
import { ForumService } from '../../../core/services/forum.service';
import { SujetForum, TechnologieForum } from '../../../core/models/forum.model';

type Onglet = 'ouverts' | 'tous' | 'resolus' | 'miens';

/** Forum (encadreur) : répondre aux apprenants et lancer des discussions. */
@Component({
  selector: 'app-forum-encadreur',
  standalone: true,
  imports: [DatePipe, FormsModule, RouterLink, MatIcon],
  templateUrl: './forum.html',
  styleUrl: './forum.css',
})
export class ForumEncadreurComponent implements OnInit {
  private service = inject(ForumService);
  private router = inject(Router);
  private snack = inject(MatSnackBar);
  private recherche$ = new Subject<string>();

  readonly onglets: { valeur: Onglet; libelle: string; icone: string }[] = [
    { valeur: 'ouverts', libelle: 'Sans réponse validée', icone: 'help' },
    { valeur: 'tous', libelle: 'Toutes', icone: 'forum' },
    { valeur: 'resolus', libelle: 'Résolues', icone: 'task_alt' },
    { valeur: 'miens', libelle: 'Mes sujets', icone: 'person' },
  ];

  onglet = signal<Onglet>('ouverts');
  recherche = '';
  technologieId: number | null = null;

  technologies = signal<TechnologieForum[]>([]);
  sujets = signal<SujetForum[]>([]);
  chargement = signal(true);
  erreur = signal('');
  page = signal(1);
  dernierePage = signal(1);
  total = signal(0);

  // Fenêtre « Nouveau sujet »
  creationOuverte = signal(false);
  envoi = signal(false);
  erreurs = signal<Record<string, string>>({});
  nouveau = { titre: '', contenu: '', technologie_id: null as number | null };

  constructor() {
    this.recherche$.pipe(debounceTime(400), takeUntilDestroyed()).subscribe(() => this.charger(1));
  }

  ngOnInit(): void {
    this.service.technologies().subscribe({ next: (t) => this.technologies.set(t) });
    this.charger(1);
  }

  charger(page: number): void {
    this.chargement.set(true);
    this.erreur.set('');

    const o = this.onglet();
    this.service
      .sujets({
        page,
        recherche: this.recherche,
        technologie_id: this.technologieId,
        est_resolu: o === 'ouverts' ? false : o === 'resolus' ? true : null,
        mes_sujets: o === 'miens',
      })
      .pipe(finalize(() => this.chargement.set(false)))
      .subscribe({
        next: (r) => {
          this.sujets.set(r.data);
          this.page.set(r.meta?.current_page ?? 1);
          this.dernierePage.set(r.meta?.last_page ?? 1);
          this.total.set(r.meta?.total ?? r.data.length);
        },
        error: (e: HttpErrorResponse) => this.erreur.set(texteErreur(e)),
      });
  }

  choisirOnglet(o: Onglet): void {
    this.onglet.set(o);
    this.charger(1);
  }

  surRecherche(): void {
    this.recherche$.next(this.recherche);
  }

  roleLibelle(role: string | null | undefined): string {
    return role === 'ENCADREUR' ? 'Encadreur' : role === 'ADMIN' ? 'Admin' : '';
  }

  // ============== Nouveau sujet ==============

  ouvrirCreation(): void {
    this.nouveau = { titre: '', contenu: '', technologie_id: this.technologieId };
    this.erreurs.set({});
    this.creationOuverte.set(true);
  }

  fermerCreation(): void {
    if (!this.envoi()) this.creationOuverte.set(false);
  }

  publier(): void {
    const titre = this.nouveau.titre.trim();
    const contenu = this.nouveau.contenu.trim();
    const e: Record<string, string> = {};

    if (titre.length < 10) e['titre'] = 'Le titre doit contenir au moins 10 caractères.';
    if (!this.nouveau.technologie_id) e['technologie_id'] = 'Choisissez la technologie concernée.';
    if (contenu.length < 20) e['contenu'] = 'Le message doit contenir au moins 20 caractères.';
    this.erreurs.set(e);
    if (Object.keys(e).length) return;

    this.envoi.set(true);
    this.service
      .creerSujet({ titre, contenu, technologie_id: this.nouveau.technologie_id! })
      .pipe(finalize(() => this.envoi.set(false)))
      .subscribe({
        next: (s) => {
          this.creationOuverte.set(false);
          this.snack.open('Sujet publié : les apprenants peuvent y répondre.', 'OK', { duration: 3500 });
          this.router.navigate(['/encadreur/forum', s.id]);
        },
        error: (err: HttpErrorResponse) => {
          const champs = err.error?.errors as Record<string, string[]> | undefined;
          if (err.status === 422 && champs) {
            this.erreurs.set(Object.fromEntries(Object.entries(champs).map(([k, v]) => [k, v[0]])));
          } else {
            this.snack.open(texteErreur(err), 'OK', { duration: 4000 });
          }
        },
      });
  }
}
