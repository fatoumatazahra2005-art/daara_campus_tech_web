
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../../environments/environment';
import { Quiz, QuizRequest } from '../models/quiz.model';

@Injectable({
  providedIn: 'root'
})
export class QuizService {

  private http = inject(HttpClient);

  private apiUrl = `${environment.apiUrl}/encadreur`;

  // Récupérer le quiz d'un chapitre
  getQuiz(idChapitre: number): Observable<any> {
    return this.http.get<any>(
      `${this.apiUrl}/chapitres/${idChapitre}/quiz`
    );
  }

  // Créer un quiz dans un chapitre
  creerQuiz(
    idChapitre: number,
    data: QuizRequest
  ): Observable<any> {
    return this.http.post<any>(
      `${this.apiUrl}/chapitres/${idChapitre}/quiz`,
      data
    );
  }

  // Modifier un quiz
  modifierQuiz(
    idQuiz: number,
    data: QuizRequest
  ): Observable<any> {
    return this.http.put<any>(
      `${this.apiUrl}/quiz/${idQuiz}`,
      data
    );
  }

  // Supprimer un quiz
  supprimerQuiz(idQuiz: number): Observable<any> {
    return this.http.delete<any>(
      `${this.apiUrl}/quiz/${idQuiz}`
    );
  }
}
