import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';

import { environment } from '../../../../environments/environment';
import { PageRendus, RenduAdmin, SuggestionCorrecteur, VueRendus } from '../models/rendu.module';


@Injectable({ providedIn: 'root' })
export class RenduAdminService {
  private http = inject(HttpClient);
  private url = `${environment.apiUrl}/admin/rendus`;

  lister(f: { page?: number; vue?: VueRendus; recherche?: string } = {}): Observable<PageRendus> {
    let params = new HttpParams().set('page', f.page ?? 1).set('vue', f.vue ?? 'a_affecter');
    if (f.recherche?.trim()) params = params.set('recherche', f.recherche.trim());

    return this.http.get<any>(this.url, { params }).pipe(
      map((r) => ({ data: r.data ?? [], ...r.meta, compteurs: r.compteurs ?? {} }) as PageRendus),
    );
  }

  suggestions(renduId: number): Observable<SuggestionCorrecteur[]> {
    return this.http.get<{ data: SuggestionCorrecteur[] }>(`${this.url}/${renduId}/suggestions`).pipe(map((r) => r.data ?? []));
  }

  affecter(renduId: number, correcteurId: number): Observable<RenduAdmin> {
    return this.http
      .patch<{ data: RenduAdmin }>(`${this.url}/${renduId}/affecter`, { correcteur_id: correcteurId })
      .pipe(map((r) => r.data));
  }
}
