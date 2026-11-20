import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';

import { environment } from '../../../../environments/environment';
import { DetailInscription, FiltresSuivi, PageSuivi } from '../models/suivi-apprenants.model';

@Injectable({ providedIn: 'root' })
export class SuiviApprenantsService {
  private http = inject(HttpClient);
  private url = `${environment.apiUrl}/encadreur`;

  lister(f: FiltresSuivi = {}): Observable<PageSuivi> {
    let params = new HttpParams().set('page', f.page ?? 1).set('par_page', 15);
    if (f.cours_id) params = params.set('cours_id', f.cours_id);
    if (f.statut) params = params.set('statut', f.statut);
    if (f.recherche?.trim()) params = params.set('recherche', f.recherche.trim());

    return this.http.get<PageSuivi>(`${this.url}/apprenants`, { params });
  }

  detail(inscriptionId: number): Observable<DetailInscription> {
    return this.http
      .get<{ data: DetailInscription }>(`${this.url}/inscriptions/${inscriptionId}`)
      .pipe(map((r) => r.data));
  }
}
