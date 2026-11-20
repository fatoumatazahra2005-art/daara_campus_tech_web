import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';

import { messageErreur } from '../../../core/interceptors/error.interceptor';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-connexion',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './connexion.html',
  styleUrl: './connexion.css',
})
export class ConnexionComponent {
  private authService = inject(AuthService);
  private router = inject(Router);

  // Champs du formulaire
  email = signal('');
  password = signal('');
  motDePasseVisible = signal(false);

  // États de la connexion
  erreur = signal('');
  chargement = signal(false);

  seConnecter(): void {
    if (this.chargement()) return;

    if (!this.email().trim() || !this.password()) {
      this.erreur.set('Saisissez votre adresse e-mail et votre mot de passe.');
      return;
    }

    this.erreur.set('');
    this.chargement.set(true);

    this.authService
      .connexion(this.email().trim(), this.password())
      .pipe(finalize(() => this.chargement.set(false)))
      .subscribe({
        next: () => {
          // Le web est réservé aux administrateurs et aux encadreurs.
          if (!this.authService.aRole('ADMIN', 'ENCADREUR')) {
            this.authService.viderSession();
            this.erreur.set(
              'Cet espace est réservé aux encadreurs et aux administrateurs. ' +
              "Les apprenants utilisent l'application mobile.",
            );
            return;
          }

          this.router.navigateByUrl(this.authService.routeAccueil());
        },
        error: (err) => {
          this.erreur.set(
            err.status === 401 || err.status === 422
              ? 'Adresse e-mail ou mot de passe incorrect.'
              : messageErreur(err),
          );
        },
      });
  }

  basculerMotDePasse(): void {
    this.motDePasseVisible.update((v) => !v);
  }
}
