import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';

import { environment } from '../../../../environments/environment';
import { PageCorrections, RenduACorriger, VueCorrections } from '../models/Correction.model';

@Injectable({ providedIn: 'root' })
export class CorrectionService {
  private http = inject(HttpClient);
  private url = `${environment.apiUrl}/encadreur/corrections`;

  lister(vue: VueCorrections = 'a_corriger', page = 1): Observable<PageCorrections> {
    const params = new HttpParams().set('vue', vue).set('page', page);
    return this.http.get<any>(this.url, { params }).pipe(
      map((r) => ({ data: r.data ?? [], ...r.meta, compteurs: r.compteurs ?? {} }) as PageCorrections),
    );
  }

  corriger(id: number, note: number, commentaire: string): Observable<{ message: string; data: RenduACorriger }> {
    return this.http.post<{ message: string; data: RenduACorriger }>(`${this.url}/${id}/corriger`, { note, commentaire });
  }
}
