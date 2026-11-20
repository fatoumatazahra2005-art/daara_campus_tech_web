import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';

import { environment } from '../../../../environments/environment';

export type ElementContenu = 'modules' | 'chapitres' | 'quiz' | 'questions' | 'propositions';

/** Activation / désactivation (suppression logique) du contenu d'un cours par l'encadreur. */
@Injectable({ providedIn: 'root' })
export class ActivationContenuService {
  private http = inject(HttpClient);
  private url = `${environment.apiUrl}/encadreur`;

  changer(element: ElementContenu, id: number, actif: boolean): Observable<{ id: number; actif: boolean }> {
    return this.http
      .patch<{ data: { id: number; actif: boolean } }>(`${this.url}/${element}/${id}/${actif ? 'activer' : 'desactiver'}`, {})
      .pipe(map((r) => r.data));
  }
}
