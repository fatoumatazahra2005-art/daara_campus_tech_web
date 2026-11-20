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

interface SectionNavigation {
  titre: string;
  liens: LienNavigation[];
}

/** Clé de mémorisation de la barre repliée (par navigateur). */
const CLE_REPLIE = 'dara_admin_sidebar_replie';

@Component({
  selector: 'app-admin-layout',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, MatIcon, MatMenuModule, MatTooltipModule],
  templateUrl: './admin-layout.html',
  styleUrl: './admin-layout.css',
})
export class AdminLayoutComponent {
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
   * Menu par sections. N'ajoutez un lien que lorsque sa route existe dans app.routes.ts
   * (sinon la route « ** » renvoie vers la connexion, puis vers le tableau de bord).
   * « Mon profil » est dans le menu de l'avatar (en-tête).
   */
  readonly sections: SectionNavigation[] = [
    {
      titre: 'Général',
      liens: [{ libelle: 'Tableau de bord', icone: 'dashboard', route: '/admin/dashboard', exact: true }],
    },
    {
      titre: 'Pédagogie',
      liens: [
        { libelle: 'Validation des cours', icone: 'fact_check', route: '/admin/validation-cours' },
        { libelle: 'Parcours', icone: 'route', route: '/admin/parcours' },
        { libelle: 'Technologies', icone: 'code', route: '/admin/technologies' },
        { libelle: 'Rendus de projet', icone: 'assignment_turned_in', route: '/admin/rendus' },
      ],
    },
    {
      titre: 'Utilisateurs',
      liens: [{ libelle: 'Utilisateurs', icone: 'people', route: '/admin/utilisateurs' }],
    },
    {
      titre: 'Abonnements',
      liens: [
        { libelle: 'Formules', icone: 'sell', route: '/admin/formules' },
        { libelle: 'Abonnements', icone: 'card_membership', route: '/admin/abonnements' },
      ],
    },
    {
      titre: 'Communauté',
      liens: [{ libelle: 'Modération du forum', icone: 'forum', route: '/admin/moderation' }],
    },
    {
      titre: 'Paramètres',
      liens: [{ libelle: 'Référentiel', icone: 'tune', route: '/admin/referentiel' }],
    },
  ];

  /** URL courante (pour le titre de l'en-tête). */
  private readonly url = toSignal(
    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );

  readonly titrePage = computed(() => {
    const url = this.url().split('?')[0];

    if (/\/validation-cours\/\d+/.test(url)) return 'Examen d’un cours';
    if (url.includes('/utilisateurs/ajouter')) return 'Nouvel utilisateur';
    if (url.includes('/utilisateurs/modifier')) return 'Modifier un utilisateur';
    if (url.includes('/utilisateurs/details')) return 'Fiche utilisateur';
    if (url.startsWith('/admin/profil')) return 'Mon profil';

    const liens = this.sections.flatMap((s) => s.liens);
    return liens.find((l) => url.startsWith(l.route))?.libelle ?? 'Administration';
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
    this.router.navigate(['/admin/profil']);
  }

  /** La session est vidée et l'utilisateur renvoyé vers /connexion, même si l'appel échoue. */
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
