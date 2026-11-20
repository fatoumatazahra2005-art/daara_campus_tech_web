import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, finalize, tap } from 'rxjs';

import { environment } from '../../../../environments/environment';
import { AuthResponse } from '../models/auth-response.model';
import { Utilisateur } from '../models/utilisateur.model';

export type Role = 'ADMIN' | 'ENCADREUR' | 'APPRENANT';

const CLE_TOKEN = 'dara_token';
const CLE_UTILISATEUR = 'dara_utilisateur';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);

  private apiUrl = `${environment.apiUrl}/auth`;

  /** Utilisateur connecté (null si déconnecté), lisible partout : auth.utilisateur() */
  private readonly _utilisateur = signal<Utilisateur | null>(this.lireUtilisateur());
  readonly utilisateur = this._utilisateur.asReadonly();
  readonly estConnecte = computed(() => this._utilisateur() !== null && this.getToken() !== null);
  readonly role = computed<Role | null>(() => this.extraireRole(this._utilisateur()));

  constructor() {
    this.migrerAnciennesCles();
  }

  // ============== Connexion / déconnexion ==============

  connexion(email: string, password: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/web/login`, { email, password }).pipe(
      tap((response) => {
        localStorage.setItem(CLE_TOKEN, response.token);
        localStorage.setItem(CLE_UTILISATEUR, JSON.stringify(response.utilisateur));
        this._utilisateur.set(response.utilisateur);
      }),
    );
  }

  /** Déconnecte côté serveur puis nettoie la session locale, même si l'appel échoue. */
  deconnexion(): Observable<unknown> {
    return this.http.post(`${this.apiUrl}/logout`, {}).pipe(
      finalize(() => {
        this.viderSession();
        this.router.navigate(['/connexion']);
      }),
    );
  }

  /** Nettoyage local seul (ex. jeton refusé par l'API : 401). */
  viderSession(): void {
    localStorage.removeItem(CLE_TOKEN);
    localStorage.removeItem(CLE_UTILISATEUR);
    this._utilisateur.set(null);
  }

  /** Met à jour l'utilisateur connecté (ex. après « Mon profil ») : en-tête et localStorage. */
  mettreAJourUtilisateur(modifs: Partial<Utilisateur>): void {
    const actuel = this._utilisateur();
    if (!actuel) return;

    const maj = { ...actuel, ...modifs } as Utilisateur;
    localStorage.setItem(CLE_UTILISATEUR, JSON.stringify(maj));
    this._utilisateur.set(maj);
  }

  // ============== Lecture ==============

  getToken(): string | null {
    return localStorage.getItem(CLE_TOKEN);
  }

  getUtilisateur(): Utilisateur | null {
    return this._utilisateur();
  }

  aRole(...roles: Role[]): boolean {
    const role = this.role();
    return role !== null && roles.includes(role);
  }

  /** Page d'accueil selon le rôle, utilisée après la connexion et par les guards. */
  routeAccueil(): string {
    switch (this.role()) {
      case 'ADMIN':
        return '/admin';
      case 'ENCADREUR':
        return '/encadreur';
      default:
        return '/connexion';
    }
  }

  // ============== Interne ==============

  /**
   * Accepte role: 'ADMIN', role: { value: 'ADMIN' } ou role: { nom: 'ADMIN' }.
   * Adaptez si votre API renvoie le rôle autrement.
   */
  private extraireRole(u: Utilisateur | null): Role | null {
    if (!u) return null;
    const brut = (u as any).role;
    const valeur = typeof brut === 'string' ? brut : brut?.value ?? brut?.nom ?? brut?.libelle;
    return valeur ? (String(valeur).toUpperCase() as Role) : null;
  }

  private lireUtilisateur(): Utilisateur | null {
    const json = localStorage.getItem(CLE_UTILISATEUR) ?? localStorage.getItem('codebuddy_utilisateur');
    try {
      return json ? (JSON.parse(json) as Utilisateur) : null;
    } catch {
      return null;
    }
  }

  /** Reprend une session ouverte avec les anciennes clés codebuddy_*. */
  private migrerAnciennesCles(): void {
    const ancienToken = localStorage.getItem('codebuddy_token');
    const ancienUtilisateur = localStorage.getItem('codebuddy_utilisateur');
    if (ancienToken && !localStorage.getItem(CLE_TOKEN)) {
      localStorage.setItem(CLE_TOKEN, ancienToken);
      if (ancienUtilisateur) localStorage.setItem(CLE_UTILISATEUR, ancienUtilisateur);
    }
    localStorage.removeItem('codebuddy_token');
    localStorage.removeItem('codebuddy_utilisateur');
  }
}
