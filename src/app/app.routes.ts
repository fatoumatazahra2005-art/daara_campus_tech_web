import { Routes } from '@angular/router';

import { inviteGuard, roleGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  // ============== Démarrage ==============
  { path: '', redirectTo: 'connexion', pathMatch: 'full' },

  // ============== Authentification ==============
  {
    path: 'connexion',
    canActivate: [inviteGuard],
    loadComponent: () =>
      import('./features/auth/connexion/connexion').then((m) => m.ConnexionComponent),
  },

  // ============== Espace administrateur ==============
  {
    path: 'admin',
    canActivate: [roleGuard('ADMIN')],
    loadComponent: () =>
      import('./features/admin/layout/admin-layout').then((m) => m.AdminLayoutComponent),
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./features/admin/pages/dashboard/dashboard').then((m) => m.AdminDashboardComponent),
      },

      // Validation des cours
      {
        path: 'validation-cours',
        loadComponent: () =>
          import('./features/admin/pages/validation-cours/validation-cours').then((m) => m.ValidationCours),
      },
      {
        path: 'validation-cours/:id',
        loadComponent: () =>
          import('./features/admin/pages/validation-cours/details-cours/details-cours').then((m) => m.DetailsCours),
      },

      // Utilisateurs
      {
        path: 'utilisateurs',
        loadComponent: () =>
          import('./features/admin/pages/utilisateurs/utilisateur-list/utilisateur-list')
            .then((m) => m.UtilisateursComponent),
      },
      {
        path: 'utilisateurs/ajouter',
        loadComponent: () =>
          import('./features/admin/pages/utilisateurs/utilisateur-form/utilisateur-form').then((m) => m.UtilisateurForm),
      },
      {
        path: 'utilisateurs/modifier/:id',
        loadComponent: () =>
          import('./features/admin/pages/utilisateurs/utilisateur-form/utilisateur-form').then((m) => m.UtilisateurForm),
      },
      {
        path: 'utilisateurs/details/:id',
        loadComponent: () =>
          import('./features/admin/pages/utilisateurs/utilisateur-details/utilisateur-details').then((m) => m.UtilisateurDetails),
      },
      {
        path: 'technologies',
        loadComponent: () =>
          import('./features/admin/pages/technologies/technologies').then((m) => m.TechnologiesComponent),
      },
      {
        path: 'referentiel',
        loadComponent: () =>
          import('./features/admin/pages/referentiel/referentiel').then((m) => m.ReferentielComponent),
      },
      {
        path: 'parcours',
        loadComponent: () =>
          import('./features/admin/pages/parcours/parcours-liste/parcours-liste').then((m) => m.ParcoursListe),
      },
      {
        path: 'parcours/:id',
        loadComponent: () =>
          import('./features/admin/pages/parcours/parcours-details/parcours-details').then((m) => m.ParcoursDetails),
      },
      {
        path: 'formules',
        loadComponent: () =>
          import('./features/admin/pages/formules/formules').then((m) => m.FormulesComponent),
      },
      {
        path: 'abonnements',
        loadComponent: () =>
          import('./features/admin/pages/abonnements/abonnements-liste/abonnements-liste').then((m) => m.AbonnementsListe),
      },
      {
        path: 'abonnements/:id',
        loadComponent: () =>
          import('./features/admin/pages/abonnements/abonnement-details/abonnement-details').then((m) => m.AbonnementDetails),
      },
      // Modération du forum
      {
        path: 'moderation',
        loadComponent: () =>
          import('./features/admin/pages/moderation/moderation').then((m) => m.ModerationComponent),
      },
      {
        path: 'rendus',
        loadComponent: () =>
          import('./features/admin/pages/rendus/rendus').then((m) => m.RendusComponent),
      },
      {
        path: 'profil',
        loadComponent: () => import('./features/profil/mon-profil').then((m) => m.MonProfilComponent),
      },

    ],
  },

  // ============== Espace encadreur ==============
  {
    path: 'encadreur',
    canActivate: [roleGuard('ENCADREUR')],
    loadComponent: () => import('./features/encadreur/layout/layout').then((m) => m.LayoutComponent),
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      {
        path: 'dashboard',
        loadComponent: () => import('./features/encadreur/dashboard/dashboard').then((m) => m.Dashboard),
      },
      {
        path: 'mes-brouillons',
        loadComponent: () =>
          import('./features/encadreur/mes-brouillons/mes-brouillons').then((m) => m.MesBrouillonsComponent),
      },

      // Création et édition de cours (même composant)
      {
        path: 'cours/nouveau',
        loadComponent: () =>
          import('./features/encadreur/cours/creation-cours/creation-cours').then((m) => m.CreationCoursComponent),
      },
      {
        path: 'cours/:id/modifier',
        loadComponent: () =>
          import('./features/encadreur/cours/creation-cours/creation-cours').then((m) => m.CreationCoursComponent),
      },
      {
        path: 'cours/:id/apercu',
        loadComponent: () =>
          import('./features/encadreur/cours/creation-cours/components/apercu-cours/apercu-cours').then((m) => m.ApercuCours),
      },
      {
        path: 'cours',
        pathMatch: 'full',
        loadComponent: () =>
          import('./features/encadreur/mes-cours/mes-cours').then((m) => m.MesCoursComponent),
      },
      {
        path: 'corrections',
        loadComponent: () =>
          import('./features/encadreur/corrections/corrections').then((m) => m.CorrectionsComponent),
      },
      {
        path: 'forum',
        loadComponent: () =>
          import('./features/encadreur/forum/forum').then((m) => m.ForumEncadreurComponent),
      },
      {
        path: 'forum/:id',
        loadComponent: () =>
          import('./features/encadreur/forum/sujet-forum/sujet-forum').then((m) => m.SujetForumComponent),
      },
      {
        path: 'apprenants',
        loadComponent: () =>
          import('./features/encadreur/apprenants/apprenants').then((m) => m.ApprenantsComponent),
      },
      {
        path: 'profil',
        loadComponent: () => import('./features/profil/mon-profil').then((m) => m.MonProfilComponent),
      },
    ],
  },

  // ============== Route inconnue ==============
  { path: '**', redirectTo: 'connexion' },
];
