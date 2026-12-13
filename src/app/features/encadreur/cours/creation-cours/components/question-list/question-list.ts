import { Component, EventEmitter, Input, Output } from '@angular/core';
import { MatIcon } from '@angular/material/icon';

import { Question } from '../../../../../../core/models/question.model';

const TYPES: Record<string, { libelle: string; icone: string; classe: string }> = {
  CHOIX_UNIQUE: { libelle: 'Choix unique', icone: 'radio_button_checked', classe: 'type-unique' },
  CHOIX_MULTIPLE: { libelle: 'Choix multiple', icone: 'check_box', classe: 'type-multiple' },
  VRAI_FAUX: { libelle: 'Vrai / Faux', icone: 'rule', classe: 'type-vf' },
};

@Component({
  selector: 'app-question-list',
  standalone: true,
  imports: [MatIcon],
  templateUrl: './question-list.html',
  styleUrl: './question-list.css',
})
export class QuestionListComponent {
  @Input() questions: Question[] = [];

  /** Clé de l'élément en cours d'activation / désactivation (« questions-12 », « propositions-40 »). */
  @Input() bascule: string | null = null;

  @Output() modifier = new EventEmitter<Question>();
  @Output() basculerQuestion = new EventEmitter<Question>();
  @Output() basculerProposition = new EventEmitter<{ question: Question; proposition: any }>();
  @Output() supprimerQuestion = new EventEmitter<Question>();
  @Output() supprimerProposition = new EventEmitter<{ question: Question; proposition: any }>();

  readonly lettres = 'ABCDEFGHIJ';

  /** Seules les questions actives comptent dans le score (points obtenus ÷ total × 100). */
  get questionsActives(): Question[] {
    return this.questions.filter((q) => this.estActif(q));
  }

  get totalPoints(): number {
    return this.questionsActives.reduce((total, q) => total + (Number((q as any).points) || 0), 0);
  }

  get nbInactives(): number {
    return this.questions.length - this.questionsActives.length;
  }

  /** Un élément sans champ « actif » est considéré actif. */
  estActif(element: any): boolean {
    return element?.actif !== false;
  }

  questionEnBascule(question: Question): boolean {
    return this.bascule === `questions-${question.id}`;
  }

  propositionEnBascule(proposition: any): boolean {
    return this.bascule === `propositions-${proposition.id}`;
  }

  /** Accepte type: 'CHOIX_UNIQUE' ou type: { value: 'CHOIX_UNIQUE' }. */
  typeDe(question: Question): { libelle: string; icone: string; classe: string } {
    const brut = (question as any).type;
    const valeur = typeof brut === 'string' ? brut : brut?.value;
    return TYPES[valeur] ?? { libelle: valeur ?? 'Question', icone: 'help', classe: 'type-unique' };
  }

  /** Toutes les propositions, actives et inactives : l'encadreur doit pouvoir les réactiver. */
  propositionsDe(question: Question): { id: number; texte: string; est_correcte: boolean; actif?: boolean }[] {
    return (question as any).propositions ?? [];
  }
}
