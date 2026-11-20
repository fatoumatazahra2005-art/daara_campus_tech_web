import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { AuthService, Role } from '../services/auth.service';

/** Page accessible seulement si connecté. */
export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  return auth.estConnecte() ? true : router.createUrlTree(['/connexion']);
};

/** Page réservée à certains rôles : canActivate: [roleGuard('ADMIN')] */
export const roleGuard = (...roles: Role[]): CanActivateFn => () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (!auth.estConnecte()) return router.createUrlTree(['/connexion']);
  if (auth.aRole(...roles)) return true;

  // Connecté mais pas le bon rôle : retour à son propre espace.
  return router.createUrlTree([auth.routeAccueil()]);
};

/** Page de connexion : un utilisateur déjà connecté est envoyé vers son espace. */
/** Page de connexion : un admin ou un encadreur déjà connecté est envoyé vers son espace. */
export const inviteGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (!auth.estConnecte()) return true;

  // Session d'un rôle sans accès web (apprenant) : on la vide et on affiche la connexion.
  if (!auth.aRole('ADMIN', 'ENCADREUR')) {
    auth.viderSession();
    return true;
  }

  return router.createUrlTree([auth.routeAccueil()]);
};
