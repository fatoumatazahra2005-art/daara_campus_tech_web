import { Component, computed, HostListener, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { MatIcon } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatTooltipModule } from '@angular/material/tooltip';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map } from 'rxjs';

import { AuthService } from '../../../core/services/auth.service';

interface LienNavigation {
  libelle: string;
  icone: string;
  route: string;
  exact?: boolean;
}

/** Clé de mémorisation de la barre repliée (distincte de celle de l'admin). */
const CLE_REPLIE = 'dara_encadreur_sidebar_replie';

@Component({
  selector: 'app-encadreur-layout',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, RouterOutlet, MatIcon, MatMenuModule, MatTooltipModule],
  templateUrl: './layout.html',
  styleUrl: './layout.css',
})
export class LayoutComponent {
  private auth = inject(AuthService);
  private router = inject(Router);

  readonly utilisateur = this.auth.utilisateur;

  readonly initiales = computed(() => {
    const u = this.utilisateur();
    return u ? `${u.prenom?.[0] ?? ''}${u.nom?.[0] ?? ''}`.toUpperCase() : '';
  });

  /** Barre latérale ouverte (petit écran uniquement). */
  readonly menuOuvert = signal(false);

  /** Barre latérale repliée en colonne d'icônes (grand écran), mémorisée. */
  readonly replie = signal(this.lireRepli());

  /**
   * Liens de la barre latérale.
   * N'ajoutez un lien que lorsque sa route existe dans app.routes.ts
   * (sinon la route « ** » renvoie vers la connexion).
   * « Mon profil » est dans le menu de l'avatar (en-tête).
   */
  readonly liens: LienNavigation[] = [
    { libelle: 'Tableau de bord', icone: 'dashboard', route: '/encadreur/dashboard', exact: true },
    { libelle: 'Mes cours', icone: 'menu_book', route: '/encadreur/cours', exact: true },
    { libelle: 'Nouveau cours', icone: 'add_circle', route: '/encadreur/cours/nouveau', exact: true },
    { libelle: 'Corrections', icone: 'grading', route: '/encadreur/corrections' },
    { libelle: 'Forum', icone: 'forum', route: '/encadreur/forum' },
    { libelle: 'Apprenants', icone: 'groups', route: '/encadreur/apprenants' },
  ];

  /** Titre de l'en-tête, déduit de l'URL courante. */
  private readonly url = toSignal(
    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );

  readonly titrePage = computed(() => {
    const url = this.url().split('?')[0];
    if (url.includes('/cours/nouveau')) return 'Nouveau cours';
    if (url.includes('/modifier')) return 'Modifier le cours';
    if (url.includes('/apercu')) return 'Aperçu du cours';
    if (url.startsWith('/encadreur/profil')) return 'Mon profil';
    return this.liens.find((l) => url.startsWith(l.route))?.libelle ?? 'Espace encadreur';
  });

  constructor() {
    // Referme le menu mobile après chaque navigation.
    this.router.events
      .pipe(filter((e) => e instanceof NavigationEnd))
      .subscribe(() => this.menuOuvert.set(false));
  }

  basculerMenu(): void {
    this.menuOuvert.update((v) => !v);
  }

  /** Replie ou déplie la barre latérale (grand écran) et mémorise le choix. */
  basculerRepli(): void {
    this.replie.update((v) => !v);
    try {
      localStorage.setItem(CLE_REPLIE, this.replie() ? '1' : '0');
    } catch {
      // Stockage indisponible (navigation privée) : le choix vaut pour cette session seulement.
    }
  }

  /** Raccourci Ctrl+B (ou Cmd+B) pour replier / déplier la barre. */
  @HostListener('document:keydown', ['$event'])
  surTouche(e: KeyboardEvent): void {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
      e.preventDefault();
      this.basculerRepli();
    }
  }

  allerAuProfil(): void {
    this.router.navigate(['/encadreur/profil']);
  }

  deconnexion(): void {
    this.auth.deconnexion().subscribe({ error: () => {} });
  }

  private lireRepli(): boolean {
    try {
      return localStorage.getItem(CLE_REPLIE) === '1';
    } catch {
      return false;
    }
  }
}
