
import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';

import { environment } from '../../../../environments/environment';

import {
  Utilisateur,
  UtilisateurApi,
  ReponsePaginee,
  CreerUtilisateurRequest,
  ModifierUtilisateurRequest
} from '../models/utilisateur.model';

@Injectable({
  providedIn: 'root'
})
export class UtilisateurService {

  private http = inject(HttpClient);

  private apiUrl = `${environment.apiUrl}/admin/utilisateurs`;

  // LISTER LES UTILISATEURS
  lister(
    page: number = 1,
    parPage: number = 10,
    recherche: string = '',
    role: string = '',
    statut: string = ''
  ): Observable<ReponsePaginee<Utilisateur>> {

    let params = new HttpParams()
      .set('page', page)
      .set('par_page', parPage);

    if (recherche.trim()) {
      params = params.set('recherche', recherche.trim());
    }

    if (role) {
      params = params.set('role', role);
    }

    if (statut) {
      params = params.set('statut', statut);
    }

    return this.http
      .get<ReponsePaginee<UtilisateurApi>>(this.apiUrl, { params })
      .pipe(
        map(reponse => ({
          ...reponse,
          data: reponse.data.map(utilisateur => ({
            id: utilisateur.id,
            nom: utilisateur.nom,
            prenom: utilisateur.prenom,
            email: utilisateur.email,
            telephone: utilisateur.telephone,
            role: utilisateur.role!,
            statut_compte: utilisateur.statut_compte!
          }))
        }))
      );
  }

  // CRÉER UN UTILISATEUR
  creer(donnees: CreerUtilisateurRequest): Observable<UtilisateurApi> {
    return this.http.post<UtilisateurApi>(
      this.apiUrl,
      donnees
    );
  }

  // MODIFIER UN UTILISATEUR
  modifier(
    id: number,
    donnees: ModifierUtilisateurRequest
  ): Observable<UtilisateurApi> {
    return this.http.put<UtilisateurApi>(
      `${this.apiUrl}/${id}`,
      donnees
    );
  }

  // SUPPRIMER UN UTILISATEUR
  supprimer(id: number): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(
      `${this.apiUrl}/${id}`
    );
  }

  // BLOQUER UN UTILISATEUR
  bloquer(id: number): Observable<UtilisateurApi> {
    return this.http.post<UtilisateurApi>(
      `${this.apiUrl}/${id}/bloquer`,
      {}
    );
  }

  // DÉSACTIVER UN UTILISATEUR
  desactiver(id: number): Observable<UtilisateurApi> {
    return this.http.post<UtilisateurApi>(
      `${this.apiUrl}/${id}/desactiver`,
      {}
    );
  }

  // ACTIVER UN UTILISATEUR
  activer(id: number): Observable<UtilisateurApi> {
    return this.http.post<UtilisateurApi>(
      `${this.apiUrl}/${id}/activer`,
      {}
    );
  }

  // CONSULTER UN UTILISATEUR
  consulter(id: number): Observable<UtilisateurApi> {
    return this.http.get<UtilisateurApi>(
      `${this.apiUrl}/${id}`
    );
  }
}
