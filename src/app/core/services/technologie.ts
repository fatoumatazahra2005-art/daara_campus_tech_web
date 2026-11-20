import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { Technologie } from '../models/technologie.model';

@Injectable({
  providedIn: 'root'
})
export class TechnologieService {

  private http = inject(HttpClient);

  private apiUrl = `${environment.apiUrl}/technologies`;

  // Récupérer toutes les technologies
  getTechnologies(): Observable<{ data: Technologie[] }> {
    return this.http.get<{ data: Technologie[] }>(this.apiUrl);
  }
}
