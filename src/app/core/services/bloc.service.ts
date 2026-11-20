
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../../environments/environment';
import { Bloc, BlocRequest } from '../models/bloc.model';

@Injectable({
  providedIn: 'root'
})
export class BlocService {

  private http = inject(HttpClient);

  private apiUrl = `${environment.apiUrl}/encadreur`;

  // Ajouter un bloc dans un chapitre
  creerBloc(
    idChapitre: number,
    data: BlocRequest
  ): Observable<any> {
    return this.http.post<any>(
      `${this.apiUrl}/chapitres/${idChapitre}/blocs`,
      data
    );
  }

  // Modifier un bloc
  modifierBloc(
    idBloc: number,
    data: BlocRequest
  ): Observable<any> {
    return this.http.put<any>(
      `${this.apiUrl}/blocs/${idBloc}`,
      data
    );
  }

  // Supprimer un bloc
  supprimerBloc(idBloc: number): Observable<any> {
    return this.http.delete<any>(
      `${this.apiUrl}/blocs/${idBloc}`
    );
  }
}
