import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';


import { environment } from '../../../../environments/environment';
import {
  MessageAdmin,
  MessageMasque,
  Page,
  Signalement,
  SujetAdmin,
} from '../models/moderation.model';

/** Accepte la pagination Laravel brute ({ data, current_page… }) ou une Resource ({ data, meta }). */
function paginer<T>(r: any): Page<T> {
  return r?.meta ? { data: r.data, ...r.meta } : r;
}

@Injectable({ providedIn: 'root' })
export class ModerationService {
  private http = inject(HttpClient);
  private url = `${environment.apiUrl}/admin`;

  /** traite : true = traités, false = à traiter, null = tous. Envoyé en 1/0 (règle boolean de Laravel). */
  listerSignalements(f: { page?: number; traite?: boolean | null; recherche?: string } = {}): Observable<Page<Signalement>> {
    let params = new HttpParams().set('page', f.page ?? 1).set('par_page', 10);
    if (f.traite !== null && f.traite !== undefined) params = params.set('traite', f.traite ? 1 : 0);
    if (f.recherche?.trim()) params = params.set('recherche', f.recherche.trim());

    return this.http
      .get<any>(`${this.url}/signalements`, { params })
      .pipe(map((r) => paginer<Signalement>(r)));
  }

  /** Nombre de signalements à traiter (pour le compteur de l'onglet). */
  compterATraiter(): Observable<number> {
    const params = new HttpParams().set('traite', 0).set('par_page', 1);
    return this.http
      .get<any>(`${this.url}/signalements`, { params })
      .pipe(map((r) => r?.meta?.total ?? r?.total ?? 0));
  }

  traiterSignalement(id: number): Observable<Signalement> {
    return this.http
      .patch<{ data: Signalement }>(`${this.url}/signalements/${id}/traiter`, {})
      .pipe(map((r) => r.data));
  }

  masquerMessage(messageId: number): Observable<MessageMasque> {
    return this.http
      .patch<{ data: MessageMasque }>(`${this.url}/messages/${messageId}/masquer`, {})
      .pipe(map((r) => r.data));
  }

  demasquerMessage(messageId: number): Observable<MessageMasque> {
    return this.http
      .patch<{ data: MessageMasque }>(`${this.url}/messages/${messageId}/demasquer`, {})
      .pipe(map((r) => r.data));
  }

  listerMasques(f: { page?: number; recherche?: string } = {}): Observable<Page<MessageMasque>> {
    let params = new HttpParams().set('page', f.page ?? 1).set('par_page', 10);
    if (f.recherche?.trim()) params = params.set('recherche', f.recherche.trim());

    return this.http
      .get<any>(`${this.url}/messages-masques`, { params })
      .pipe(map((r) => paginer<MessageMasque>(r)));
  }

  // ============== Forum (vue admin) ==============

  listerSujets(f: { page?: number; recherche?: string; avecSignalements?: boolean } = {}): Observable<Page<SujetAdmin>> {
    let params = new HttpParams().set('page', f.page ?? 1).set('par_page', 15);
    if (f.recherche?.trim()) params = params.set('recherche', f.recherche.trim());
    if (f.avecSignalements) params = params.set('avec_signalements', 1);

    return this.http
      .get<any>(`${this.url}/forum/sujets`, { params })
      .pipe(map((r) => paginer<SujetAdmin>(r)));
  }

  consulterSujet(id: number): Observable<{ sujet: SujetAdmin; messages: MessageAdmin[] }> {
    return this.http
      .get<{ data: SujetAdmin; messages: MessageAdmin[] }>(`${this.url}/forum/sujets/${id}`)
      .pipe(map((r) => ({ sujet: r.data, messages: r.messages ?? [] })));
  }
}
