import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { catchError, throwError } from 'rxjs';

import { AuthService } from '../services/auth.service';

/** Extrait un message lisible d'une erreur de l'API Laravel. */
export function messageErreur(err: HttpErrorResponse): string {
  if (err.status === 0) return 'Impossible de joindre le serveur. Vérifiez votre connexion.';

  const corps = err.error;
  if (corps?.errors && typeof corps.errors === 'object') {
    // Erreurs de validation (422) : premier message du premier champ.
    const premier = Object.values(corps.errors as Record<string, string[]>)[0];
    if (Array.isArray(premier) && premier.length) return premier[0];
  }
  if (typeof corps?.message === 'string' && corps.message) return corps.message;

  switch (err.status) {
    case 401: return 'Votre session a expiré. Reconnectez-vous.';
    case 403: return "Vous n'avez pas le droit d'effectuer cette action.";
    case 404: return 'Élément introuvable.';
    case 429: return 'Trop de tentatives. Patientez une minute.';
    default:  return 'Une erreur est survenue. Réessayez plus tard.';
  }
}

/**
 * 401 : session expirée → nettoyage et retour à la connexion.
 * 403 « compte bloqué » (RG32) → même chose.
 * 0, 403, 404, 429, 5xx : message affiché automatiquement.
 * 422 (validation, règle de gestion) : laissé au composant, qui l'affiche à côté du formulaire.
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const snackBar = inject(MatSnackBar);

  return next(req).pipe(
    catchError((err: unknown) => {
      if (!(err instanceof HttpErrorResponse)) return throwError(() => err);

      const message = messageErreur(err);
      const estConnexion = req.url.endsWith('/auth/login');
      const compteBloque = err.status === 403 && /bloqu|désactiv|desactiv/i.test(err.error?.message ?? '');

      if (!estConnexion && (err.status === 401 || compteBloque)) {
        auth.viderSession();
        location.assign('/connexion'); // rechargement complet : vide aussi l'état en mémoire
      } else if (err.status !== 422 && !estConnexion) {
        snackBar.open(message, 'Fermer', { duration: 5000, panelClass: 'snack-erreur' });
      }

      return throwError(() => err);
    }),
  );
};
