import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatIcon } from '@angular/material/icon';
import { Subject, debounceTime, finalize } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { messageErreur as texteErreur } from '../../../../../core/interceptors/error.interceptor';
import { Parcours, STATUTS_PARCOURS, StatutParcours, statutParcours } from '../../../../../core/models/parcours.model';
import { ParcoursFormulaire } from '../parcours-formulaire/parcours-formulaire';
import { ParcoursAdminService } from '../../../../../core/services/parcours-admin';
import { LogosTechnologiesComponent } from '../../../../../shared/components/logo-technologie/logo-technologie';

@Component({
  selector: 'app-parcours-liste',
  standalone: true,
  imports: [FormsModule, RouterLink, MatIcon, ParcoursFormulaire, LogosTechnologiesComponent],
  templateUrl: './parcours-liste.html',
  styleUrl: './parcours-liste.css',
})
export class ParcoursListe implements OnInit {
  private service = inject(ParcoursAdminService);
  private router = inject(Router);

  readonly statuts = STATUTS_PARCOURS;
  readonly statutDe = statutParcours;

  parcours = signal<Parcours[]>([]);
  chargement = signal(true);
  erreur = signal('');

  page = signal(1);
  dernierePage = signal(1);
  total = signal(0);

  filtre = signal<StatutParcours | null>(null);
  recherche = signal('');
  private recherche$ = new Subject<void>();

  creation = signal(false);

  readonly onglets: { valeur: StatutParcours | null; libelle: string }[] = [
    { valeur: null, libelle: 'Tous' },
    { valeur: 'BROUILLON', libelle: 'Brouillons' },
    { valeur: 'PUBLIE', libelle: 'Publiés' },
    { valeur: 'ARCHIVE', libelle: 'Archivés' },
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
          this.parcours.set(r.data ?? []);
          this.page.set(r.current_page ?? 1);
          this.dernierePage.set(r.last_page ?? 1);
          this.total.set(r.total ?? 0);
        },
        error: (err) => this.erreur.set(texteErreur(err)),
      });
  }

  choisirFiltre(statut: StatutParcours | null): void {
    this.filtre.set(statut);
    this.charger(1);
  }

  surRecherche(texte: string): void {
    this.recherche.set(texte);
    this.recherche$.next();
  }

  allerPage(p: number): void {
    if (p >= 1 && p <= this.dernierePage() && p !== this.page()) this.charger(p);
  }

  /** Après création : on ouvre directement la composition du parcours. */
  apresCreation(p: Parcours): void {
    this.creation.set(false);
    this.router.navigate(['/admin/parcours', p.id]);
  }
}
