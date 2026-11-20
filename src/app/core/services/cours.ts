import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../../environments/environment';
import { ListeCours, StatutCours } from '../models/cours.model';

@Injectable({
  providedIn: 'root',
})
export class CoursService {
  private http = inject(HttpClient);

  private apiUrl = `${environment.apiUrl}/encadreur/cours`;

  // ============== Lecture ==============

  /** Tous les cours de l'encadreur connecté. */
  getCours(): Observable<ListeCours> {
    return this.http.get<ListeCours>(this.apiUrl);
  }

  /** Cours d'un statut donné (BROUILLON par défaut). */
  getBrouillons(statut: StatutCours = 'BROUILLON'): Observable<ListeCours> {
    return this.http.get<ListeCours>(this.apiUrl, { params: { statut } });
  }

  /** Détail d'un cours (modules, chapitres, blocs…). À typer avec cours-detail.model.ts. */
  getCoursById(id: number): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/${id}`);
  }

  // ============== Écriture ==============

  /** Crée un cours (FormData pour pouvoir envoyer l'image de couverture). */
  creerCours(data: FormData): Observable<any> {
    return this.http.post<any>(this.apiUrl, data);
  }

  /**
   * Modifie un cours avec une image.
   * POST car Laravel ne lit pas un FormData envoyé en PUT :
   * la route Laravel doit accepter POST, ou ajoutez data.append('_method', 'PUT').
   */
  modifierCours(id: number, data: FormData): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/${id}`, data);
  }

  /** Supprime un cours (le backend le refuse s'il a déjà été publié). */
  supprimerCours(id: number): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}/${id}`);
  }

  /** Archive un cours (publié, en attente ou refusé) : il quitte le catalogue sans être supprimé. */
  archiverCours(id: number): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/${id}/archiver`, {});
  }

  // ============== Validation ==============

  /** Vérifie si le cours peut être soumis (chapitres, blocs, quiz…). */
  verifierCours(id: number): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/${id}/verification`);
  }

  /** Soumet le cours à la validation de l'administrateur. */
  soumettreCours(id: number): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/${id}/soumettre`, {});
  }
}
