
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../../environments/environment';
import { Chapitre, ChapitreRequest } from '../models/chapitre.model';

@Injectable({
  providedIn: 'root'
})
export class ChapitreService {

  private http = inject(HttpClient);

  private apiUrl = `${environment.apiUrl}/encadreur`;

  // Créer un chapitre dans un module
  creerChapitre(
    idModule: number,
    data: ChapitreRequest
  ): Observable<any> {
    return this.http.post<any>(
      `${this.apiUrl}/modules/${idModule}/chapitres`,
      data
    );
  }

  // Modifier un chapitre
  modifierChapitre(
    idChapitre: number,
    data: ChapitreRequest
  ): Observable<any> {
    return this.http.put<any>(
      `${this.apiUrl}/chapitres/${idChapitre}`,
      data
    );
  }

  // Supprimer un chapitre
  supprimerChapitre(idChapitre: number): Observable<any> {
    return this.http.delete<any>(
      `${this.apiUrl}/chapitres/${idChapitre}`
    );
  }
}
