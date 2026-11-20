import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';

import { environment } from '../../../../environments/environment';
import { CodeListValeur, ModificationValeur, NouvelleValeur, TypeCodeList } from '../models/codelist.model';

/** Administration du référentiel CodeList (rôle ADMIN). */
@Injectable({ providedIn: 'root' })
export class CodeListService {
  private http = inject(HttpClient);
  private url = `${environment.apiUrl}/admin/codelists`;

  types(): Observable<TypeCodeList[]> {
    return this.http.get<{ data: TypeCodeList[] }>(`${this.url}/types`).pipe(map((r) => r.data));
  }

  valeurs(type: string | null, recherche = ''): Observable<CodeListValeur[]> {
    let params = new HttpParams();
    if (type) params = params.set('type', type);
    if (recherche.trim()) params = params.set('recherche', recherche.trim());

    return this.http.get<{ data: CodeListValeur[] }>(this.url, { params }).pipe(map((r) => r.data));
  }

  ajouter(d: NouvelleValeur): Observable<CodeListValeur> {
    return this.http.post<{ data: CodeListValeur }>(this.url, d).pipe(map((r) => r.data));
  }

  modifier(id: number, d: ModificationValeur): Observable<CodeListValeur> {
    return this.http.put<{ data: CodeListValeur }>(`${this.url}/${id}`, d).pipe(map((r) => r.data));
  }

  activer(id: number): Observable<CodeListValeur> {
    return this.http.patch<{ data: CodeListValeur }>(`${this.url}/${id}/activer`, {}).pipe(map((r) => r.data));
  }

  desactiver(id: number): Observable<CodeListValeur> {
    return this.http.patch<{ data: CodeListValeur }>(`${this.url}/${id}/desactiver`, {}).pipe(map((r) => r.data));
  }

  supprimer(id: number): Observable<void> {
    return this.http.delete<unknown>(`${this.url}/${id}`).pipe(map(() => undefined));
  }
}
