import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';

import { environment } from '../../../../environments/environment';
import { ChangementMotDePasse, ModificationProfil, Profil } from '../models/profil.model';

/** Mon profil (administrateur et encadreur). */
@Injectable({ providedIn: 'root' })
export class ProfilService {
  private http = inject(HttpClient);
  private url = `${environment.apiUrl}/profil`;

  profil(): Observable<Profil> {
    return this.http.get<{ data: Profil }>(this.url).pipe(map((r) => r.data));
  }

  modifier(d: ModificationProfil): Observable<Profil> {
    return this.http.put<{ data: Profil }>(this.url, d).pipe(map((r) => r.data));
  }

  changerMotDePasse(d: ChangementMotDePasse): Observable<void> {
    return this.http.put(`${this.url}/mot-de-passe`, d).pipe(map(() => undefined));
  }
}
