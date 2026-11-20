import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';

import { environment } from '../../../../environments/environment';
import {
  DonneesProjet,
  PageParcours,
  Parcours,
  ProjetParcours,
  StatutParcours,
} from '../models/parcours.model';

@Injectable({ providedIn: 'root' })
export class ParcoursAdminService {
  private http = inject(HttpClient);
  private url = `${environment.apiUrl}/admin/parcours`;

  lister(f: { page?: number; statut?: StatutParcours | null; recherche?: string } = {}): Observable<PageParcours> {
    let params = new HttpParams().set('page', f.page ?? 1);
    if (f.statut) params = params.set('statut', f.statut);
    if (f.recherche?.trim()) params = params.set('recherche', f.recherche.trim());

    return this.http
      .get<any>(this.url, { params })
      .pipe(map((r) => (r.meta ? { data: r.data, ...r.meta } : r) as PageParcours));
  }

  consulter(id: number): Observable<Parcours> {
    return this.http.get<{ data: Parcours }>(`${this.url}/${id}`).pipe(map((r) => r.data));
  }

  creer(donnees: FormData): Observable<Parcours> {
    return this.http.post<{ data: Parcours }>(this.url, donnees).pipe(map((r) => r.data));
  }

  /** POST + _method=PUT : nécessaire pour envoyer une image en multipart. */
  modifier(id: number, donnees: FormData): Observable<Parcours> {
    donnees.set('_method', 'PUT');
    return this.http.post<{ data: Parcours }>(`${this.url}/${id}`, donnees).pipe(map((r) => r.data));
  }

  supprimer(id: number): Observable<unknown> {
    return this.http.delete(`${this.url}/${id}`);
  }

  publier(id: number): Observable<Parcours> {
    return this.http.patch<{ data: Parcours }>(`${this.url}/${id}/publier`, {}).pipe(map((r) => r.data));
  }

  archiver(id: number): Observable<Parcours> {
    return this.http.patch<{ data: Parcours }>(`${this.url}/${id}/archiver`, {}).pipe(map((r) => r.data));
  }

  // ============== Composition ==============

  ajouterCours(id: number, cours: { cours_id: number; obligatoire?: boolean }[]): Observable<Parcours> {
    return this.http.post<{ data: Parcours }>(`${this.url}/${id}/cours`, { cours }).pipe(map((r) => r.data));
  }

  modifierCours(id: number, coursId: number, donnees: { ordre?: number; obligatoire?: boolean }): Observable<Parcours> {
    return this.http.patch<{ data: Parcours }>(`${this.url}/${id}/cours/${coursId}`, donnees).pipe(map((r) => r.data));
  }

  retirerCours(id: number, coursId: number): Observable<Parcours> {
    return this.http.delete<{ data: Parcours }>(`${this.url}/${id}/cours/${coursId}`).pipe(map((r) => r.data));
  }

  // ============== Projet final ==============

  creerProjet(parcoursId: number, donnees: DonneesProjet): Observable<ProjetParcours> {
    return this.http
      .post<{ data: ProjetParcours }>(`${this.url}/${parcoursId}/projets`, donnees)
      .pipe(map((r) => r.data));
  }

  modifierProjet(projetId: number, donnees: DonneesProjet): Observable<ProjetParcours> {
    return this.http
      .put<{ data: ProjetParcours }>(`${environment.apiUrl}/admin/projets/${projetId}`, donnees)
      .pipe(map((r) => r.data));
  }

  supprimerProjet(projetId: number): Observable<unknown> {
    return this.http.delete(`${environment.apiUrl}/admin/projets/${projetId}`);
  }
  /** PATCH admin/projets/{id}/activer */
  activerProjet(id: number): Observable<unknown> {
    return this.http.patch(`${environment.apiUrl}/admin/projets/${id}/activer`, {});
  }

  /** PATCH admin/projets/{id}/desactiver */
  desactiverProjet(id: number): Observable<unknown> {
    return this.http.patch(`${environment.apiUrl}/admin/projets/${id}/desactiver`, {});
  }
}
