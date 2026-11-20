import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';

import { environment } from '../../../../environments/environment';
import {
  FiltresForum, MessageForum, PageForum, SujetForum, TechnologieForum,
} from '../models/forum.model';

/** Forum (routes communes /forum, ouvertes aux encadreurs). */
@Injectable({ providedIn: 'root' })
export class ForumService {
  private http = inject(HttpClient);
  private url = `${environment.apiUrl}/forum`;

  /** Liste paginée des sujets, avec filtres. */
  sujets(f: FiltresForum = {}): Observable<PageForum<SujetForum>> {
    let params = new HttpParams().set('page', f.page ?? 1).set('par_page', 15);

    if (f.recherche?.trim()) params = params.set('recherche', f.recherche.trim());
    if (f.technologie_id) params = params.set('technologie_id', f.technologie_id);
    if (f.est_resolu !== null && f.est_resolu !== undefined) params = params.set('est_resolu', f.est_resolu ? 1 : 0);
    if (f.mes_sujets) params = params.set('mes_sujets', 1);

    return this.http.get<PageForum<SujetForum>>(`${this.url}/sujets`, { params });
  }

  /** Le sujet complet + une page de ses réponses. */
  sujet(id: number, page = 1): Observable<{ sujet: SujetForum; messages: PageForum<MessageForum> }> {
    const params = new HttpParams().set('page', page).set('par_page', 20);

    return this.http
      .get<{ data: SujetForum; messages: PageForum<MessageForum> }>(`${this.url}/sujets/${id}`, { params })
      .pipe(map((r) => ({ sujet: r.data, messages: r.messages })));
  }

  creerSujet(donnees: { titre: string; contenu: string; technologie_id: number }): Observable<SujetForum> {
    return this.http.post<{ data: SujetForum }>(`${this.url}/sujets`, donnees).pipe(map((r) => r.data));
  }

  repondre(sujetId: number, contenu: string): Observable<MessageForum> {
    return this.http
      .post<{ data: MessageForum }>(`${this.url}/sujets/${sujetId}/messages`, { contenu })
      .pipe(map((r) => r.data));
  }

  resoudre(sujetId: number): Observable<SujetForum> {
    return this.http.post<{ data: SujetForum }>(`${this.url}/sujets/${sujetId}/resoudre`, {}).pipe(map((r) => r.data));
  }

  /** 👍 : approuver une réponse. */
  voter(messageId: number): Observable<MessageForum> {
    return this.http.post<{ data: MessageForum }>(`${this.url}/messages/${messageId}/vote`, {}).pipe(map((r) => r.data));
  }

  /** 👍 une seconde fois : retirer son approbation. */
  retirerVote(messageId: number): Observable<MessageForum> {
    return this.http.delete<{ data: MessageForum }>(`${this.url}/messages/${messageId}/vote`).pipe(map((r) => r.data));
  }

  signaler(messageId: number, motif: string): Observable<string> {
    return this.http
      .post<{ message: string }>(`${this.url}/messages/${messageId}/signalement`, { motif })
      .pipe(map((r) => r.message));
  }

  /** Technologies actives, triées par nom (filtre et création de sujet). */
  technologies(): Observable<TechnologieForum[]> {
    return this.http.get<{ data: TechnologieForum[] } | TechnologieForum[]>(`${environment.apiUrl}/technologies`).pipe(
      map((r) => (Array.isArray(r) ? r : r.data) ?? []),
      map((liste) => liste.filter((t) => t.actif !== false).sort((a, b) => a.nom.localeCompare(b.nom))),
    );
  }
}
