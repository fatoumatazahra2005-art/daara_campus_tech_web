import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';

import { environment } from '../../../../environments/environment';
import { StatistiquesAdmin } from '../models/dashboard-admin.model';

@Injectable({ providedIn: 'root' })
export class DashboardAdminService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/admin/dashboard`;

  /** Accepte { data: {...} } ou l'objet directement. */
  statistiques(): Observable<StatistiquesAdmin> {
    return this.http
      .get<StatistiquesAdmin | { data: StatistiquesAdmin }>(this.apiUrl)
      .pipe(map((r) => ('data' in r ? r.data : r) as StatistiquesAdmin));
  }
}
