import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';

import { environment } from '../../../../environments/environment';
import { Abonnement, PageAbonnements, StatutAbonnement } from '../models/abonnement.model';

@Injectable({ providedIn: 'root' })
export class AbonnementAdminService {
  private http = inject(HttpClient);
  private url = `${environment.apiUrl}/admin/abonnements`;

  lister(f: { page?: number; statut?: StatutAbonnement | null; recherche?: string } = {}): Observable<PageAbonnements> {
    let params = new HttpParams().set('page', f.page ?? 1).set('par_page', 15);
    if (f.statut) params = params.set('statut', f.statut);
    if (f.recherche?.trim()) params = params.set('recherche', f.recherche.trim());

    return this.http
      .get<any>(this.url, { params })
      .pipe(map((r) => (r.meta ? { data: r.data, ...r.meta } : r) as PageAbonnements));
  }

  /** La route renvoie { message, data }. */
  consulter(id: number): Observable<Abonnement> {
    return this.http.get<{ data: Abonnement }>(`${this.url}/${id}`).pipe(map((r) => r.data));
  }
}
