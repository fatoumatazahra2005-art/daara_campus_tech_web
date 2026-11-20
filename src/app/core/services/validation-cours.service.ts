
import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { map, Observable } from 'rxjs';

import { environment } from '../../../../environments/environment';
import { Cours } from '../models/cours.model';
import { ReponsePaginee } from '../models/utilisateur.model';
import { CoursDetail } from '../models/cours-detail.model';

interface ReponseRessource<T> {
  data: T;
}

interface ReponseListeCours<T> {
  data: T[];
  links: {
    first: string | null;
    last: string | null;
    prev: string | null;
    next: string | null;
  };
  meta: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
}

@Injectable({
  providedIn: 'root'
})
export class ValidationCoursService {

  private http = inject(HttpClient);

  private apiUrl = `${environment.apiUrl}/admin/cours`;

  // LISTER LES COURS
  lister(
    page: number = 1,
    statut: string | null = 'EN_ATTENTE_VALIDATION',
    recherche: string = '',
    aRelire = false,
  ): Observable<ReponsePaginee<Cours>> {
    let params = new HttpParams().set('page', page);
    if (statut) params = params.set('statut', statut);
    if (recherche.trim()) params = params.set('recherche', recherche.trim());
    if (aRelire) params = params.set('a_relire', 1);

    return this.http.get<ReponseListeCours<Cours>>(this.apiUrl, { params }).pipe(
      map((reponse) => ({
        data: reponse.data,
        current_page: reponse.meta.current_page,
        last_page: reponse.meta.last_page,
        per_page: reponse.meta.per_page,
        total: reponse.meta.total,
      }) as ReponsePaginee<Cours>),
    );
  }

  consulter(id: number): Observable<CoursDetail> {
    return this.http.get<ReponseRessource<CoursDetail>>(
      `${this.apiUrl}/${id}`
    ).pipe(
      map(reponse => reponse.data)
    );
  }


  // VALIDER UN COURS
  valider(id: number): Observable<Cours> {
    return this.http.post<ReponseRessource<Cours>>(
      `${this.apiUrl}/${id}/valider`,
      {}
    ).pipe(
      map(reponse => reponse.data)
    );
  }

  // REFUSER UN COURS
  refuser(id: number, motif: string) {
    return this.http.post(`${this.apiUrl}/${id}/refuser`, { motif });
  }

  // ARCHIVER UN COURS
  archiver(id: number): Observable<Cours> {
    return this.http.post<ReponseRessource<Cours>>(
      `${this.apiUrl}/${id}/archiver`,
      {}
    ).pipe(
      map(reponse => reponse.data)
    );
  }
  marquerRelu(id: number): Observable<unknown> {
    return this.http.post(`${this.apiUrl}/${id}/relu`, {});
  }
}
