import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';

import { environment } from '../../../../environments/environment';
import {
  ActionStatut,
  DonneesUtilisateur,
  FiltresUtilisateurs,
  NiveauApprenant,
  PageUtilisateurs,
  UtilisateurAdmin,
} from '../models/admin-utilisateur.model';

/** Accepte { data: utilisateur } ou l'utilisateur directement. */
const deballer = (r: any): UtilisateurAdmin =>
  r && !('email' in r) && r.data && !Array.isArray(r.data) ? r.data : r;

@Injectable({ providedIn: 'root' })
export class AdminUtilisateurService {
  private http = inject(HttpClient);
  private url = `${environment.apiUrl}/admin/utilisateurs`;

  lister(f: FiltresUtilisateurs = {}): Observable<PageUtilisateurs> {
    let params = new HttpParams()
      .set('page', f.page ?? 1)
      .set('par_page', f.par_page ?? 10);

    if (f.recherche?.trim()) params = params.set('recherche', f.recherche.trim());
    if (f.role) params = params.set('role', f.role);
    if (f.statut) params = params.set('statut', f.statut);

    // Pagination Laravel brute ({ data, current_page… }) ou Resource ({ data, meta }).
    return this.http
      .get<any>(this.url, { params })
      .pipe(map((r) => (r.meta ? { data: r.data, ...r.meta } : r) as PageUtilisateurs));
  }

  consulter(id: number): Observable<UtilisateurAdmin> {
    return this.http.get<any>(`${this.url}/${id}`).pipe(map(deballer));
  }

  creer(donnees: DonneesUtilisateur): Observable<UtilisateurAdmin> {
    return this.http.post<any>(this.url, donnees).pipe(map(deballer));
  }

  modifier(id: number, donnees: DonneesUtilisateur): Observable<UtilisateurAdmin> {
    return this.http.put<any>(`${this.url}/${id}`, donnees).pipe(map(deballer));
  }

  /** POST …/bloquer | …/activer | …/desactiver */
  changerStatut(id: number, action: ActionStatut): Observable<UtilisateurAdmin> {
    return this.http.post<any>(`${this.url}/${id}/${action}`, {}).pipe(map(deballer));
  }

  modifierNiveau(id: number, niveau: NiveauApprenant): Observable<UtilisateurAdmin> {
    return this.http.patch<any>(`${this.url}/${id}/niveau`, { niveau }).pipe(map(deballer));
  }

  reinitialiserMotDePasse(id: number, motDePasse: string, confirmation: string): Observable<unknown> {
    return this.http.patch(`${this.url}/${id}/reinitialiser-mot-de-passe`, {
      nouveau_mot_de_passe: motDePasse,
      nouveau_mot_de_passe_confirmation: confirmation,
    });
  }

  supprimer(id: number): Observable<unknown> {
    return this.http.delete(`${this.url}/${id}`);
  }
}
