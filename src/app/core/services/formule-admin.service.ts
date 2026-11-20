import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';

import { environment } from '../../../../environments/environment';
import { DonneesFormule, Formule } from '../models/formule.model';

@Injectable({ providedIn: 'root' })
export class FormuleAdminService {
  private http = inject(HttpClient);
  private url = `${environment.apiUrl}/admin/formules-abonnement`;

  /** Les formules sont peu nombreuses : on les charge toutes (50 max). */
  lister(): Observable<Formule[]> {
    const params = new HttpParams().set('par_page', 50);
    return this.http.get<{ data: Formule[] }>(this.url, { params }).pipe(map((r) => r.data ?? []));
  }

  creer(d: DonneesFormule): Observable<Formule> {
    return this.http.post<{ data: Formule }>(this.url, d).pipe(map((r) => r.data));
  }

  modifier(id: number, d: Partial<DonneesFormule>): Observable<Formule> {
    return this.http.put<{ data: Formule }>(`${this.url}/${id}`, d).pipe(map((r) => r.data));
  }

  supprimer(id: number): Observable<unknown> {
    return this.http.delete(`${this.url}/${id}`);
  }
}
