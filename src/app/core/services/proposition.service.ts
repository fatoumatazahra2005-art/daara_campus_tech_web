
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../../environments/environment';
import {
  Proposition,
  PropositionRequest
} from '../models/proposition.model';

@Injectable({
  providedIn: 'root'
})
export class PropositionService {

  private http = inject(HttpClient);

  private apiUrl = `${environment.apiUrl}/encadreur`;

  // Ajouter une proposition à une question
  creerProposition(
    idQuestion: number,
    data: PropositionRequest
  ): Observable<any> {
    return this.http.post<any>(
      `${this.apiUrl}/questions/${idQuestion}/propositions`,
      data
    );
  }

  // Modifier une proposition
  modifierProposition(
    idProposition: number,
    data: PropositionRequest
  ): Observable<any> {
    return this.http.put<any>(
      `${this.apiUrl}/propositions/${idProposition}`,
      data
    );
  }

  // Supprimer une proposition
  supprimerProposition(idProposition: number): Observable<any> {
    return this.http.delete<any>(
      `${this.apiUrl}/propositions/${idProposition}`
    );
  }
}
