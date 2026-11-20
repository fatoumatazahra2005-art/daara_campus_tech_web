
import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { map, Observable } from 'rxjs';

import { environment } from '../../../../environments/environment';
import { Module, ModuleRequest } from '../models/module.model';


@Injectable({
  providedIn: 'root'
})
export class ModuleService {

  private http = inject(HttpClient);

  private apiUrl = `${environment.apiUrl}/encadreur`;

  // Créer un module dans un cours
  creerModule(coursId: number, data: ModuleRequest): Observable<any> {
    return this.http.post<any>(
      `${this.apiUrl}/cours/${coursId}/modules`,
      data
    );
  }

  // Modifier un module
  modifierModule(idModule: number, data: ModuleRequest): Observable<any> {
    return this.http.put<any>(
      `${this.apiUrl}/modules/${idModule}`,
      data
    );
  }

  // Supprimer un module
  supprimerModule(idModule: number): Observable<any> {
    return this.http.delete<any>(
      `${this.apiUrl}/modules/${idModule}`
    );
  }


}
