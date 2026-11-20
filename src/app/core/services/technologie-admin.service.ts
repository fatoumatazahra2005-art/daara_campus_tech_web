import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';

import { environment } from '../../../../environments/environment';
import { DonneesTechnologie, Technologie } from '../models/technologie.model';

@Injectable({ providedIn: 'root' })
export class TechnologieAdminService {
  private http = inject(HttpClient);
  private urlPublique = `${environment.apiUrl}/technologies`;
  private urlAdmin = `${environment.apiUrl}/admin/technologies`;

  lister(): Observable<Technologie[]> {
    return this.http.get<{ data: Technologie[] }>(this.urlPublique).pipe(map((r) => r.data ?? []));
  }

  creer(d: DonneesTechnologie): Observable<Technologie> {
    return this.http.post<{ data: Technologie }>(this.urlAdmin, d).pipe(map((r) => r.data));
  }

  modifier(id: number, d: DonneesTechnologie): Observable<Technologie> {
    return this.http.put<{ data: Technologie }>(`${this.urlAdmin}/${id}`, d).pipe(map((r) => r.data));
  }

  supprimer(id: number): Observable<unknown> {
    return this.http.delete(`${this.urlAdmin}/${id}`);
  }
}
