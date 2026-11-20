
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../../environments/environment';
import { Question, QuestionRequest } from '../models/question.model';

@Injectable({
  providedIn: 'root'
})
export class QuestionService {

  private http = inject(HttpClient);

  private apiUrl = `${environment.apiUrl}/encadreur`;

  // Ajouter une question à un quiz
  creerQuestion(
    idQuiz: number,
    data: QuestionRequest
  ): Observable<any> {
    return this.http.post<any>(
      `${this.apiUrl}/quiz/${idQuiz}/questions`,
      data
    );
  }

  // Modifier une question
  modifierQuestion(
    idQuestion: number,
    data: QuestionRequest
  ): Observable<any> {
    return this.http.put<any>(
      `${this.apiUrl}/questions/${idQuestion}`,
      data
    );
  }

  // Supprimer une question
  supprimerQuestion(idQuestion: number): Observable<any> {
    return this.http.delete<any>(
      `${this.apiUrl}/questions/${idQuestion}`
    );
  }
}
