import { Component, EventEmitter, HostListener, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgClass } from '@angular/common';
import { MatIcon } from '@angular/material/icon';

import { QuizRequest } from '../../../../../../core/models/quiz.model';
import { QuestionFormComponent } from '../question-form/question-form';
import { QuestionListComponent } from '../question-list/question-list';

@Component({
  selector: 'app-quiz-modal',
  standalone: true,
  imports: [FormsModule, NgClass, MatIcon, QuestionFormComponent, QuestionListComponent],
  templateUrl: './quiz-modal.html',
  styleUrl: './quiz-modal.css',
})
export class QuizModalComponent {
  // État de la modale
  @Input() afficher = false;
  @Input() etapeActuelle = 1;
  @Input() chapitreQuizSelectionne: number | null = null;
  @Input() titreChapitre = '';

  /** Message d'erreur du parent, affiché dans la modale (sinon il serait caché derrière). */
  @Input() messageErreur = '';

  // Données du quiz
  @Input({ required: true }) nouveauQuiz!: QuizRequest;
  @Input() quizId: number | null = null;
  @Input() enregistrementQuiz = false;

  /** Le quiz est-il actif ? (un quiz inactif n'est plus exigé ni visible par les apprenants) */
  @Input() quizActif = true;

  /** Élément en cours d'activation / désactivation (ex. « questions-12 »), pour griser l'interrupteur. */
  @Input() bascule: string | null = null;

  // Questions
  @Input() questions: any[] = [];
  @Input() afficherFormulaireQuestion = false;
  @Input() nouvelleQuestion: any;
  @Input() questionEnModificationId: number | null = null;
  @Input() enregistrementQuestion = false;

  // Fermeture et navigation
  @Output() fermer = new EventEmitter<void>();
  @Output() changerEtape = new EventEmitter<1 | 2>();

  // Gestion du quiz
  @Output() enregistrerQuiz = new EventEmitter<void>();

  // Gestion des questions
  @Output() ajouterQuestion = new EventEmitter<void>();
  @Output() changerTypeQuestion = new EventEmitter<string>();
  @Output() ajouterProposition = new EventEmitter<void>();
  @Output() supprimerProposition = new EventEmitter<number>();
  @Output() selectionnerBonneReponse = new EventEmitter<number>();
  @Output() annulerQuestion = new EventEmitter<void>();
  @Output() enregistrerQuestion = new EventEmitter<void>();
  @Output() modifierQuestion = new EventEmitter<any>();

  // Suppression des éléments déjà enregistrés
  @Output() supprimerQuestion = new EventEmitter<any>();
  @Output() supprimerPropositionEnregistree = new EventEmitter<{
    question: any;
    proposition: any;
  }>();

  // Activation / désactivation (suppression logique)
  @Output() basculerQuiz = new EventEmitter<void>();
  @Output() supprimerQuiz = new EventEmitter<void>();
  @Output() basculerQuestion = new EventEmitter<any>();
  @Output() basculerProposition = new EventEmitter<{ question: any; proposition: any }>();

  /** Les deux modes de quiz (RG21). */
  readonly modes = [
    {
      valeur: 'ENTRAINEMENT',
      libelle: 'Entraînement',
      description: 'Pour s’exercer : il n’est pas exigé pour terminer le cours.',
      icone: 'fitness_center',
    },
    {
      valeur: 'EVALUATION',
      libelle: 'Évaluation',
      description: 'Doit être réussi pour que le cours soit terminé (et le certificat délivré).',
      icone: 'workspace_premium',
    },
  ] as const;

  /** Seuil saisi hors de 0–100 : bouton désactivé. */
  get seuilInvalide(): boolean {
    const seuil = Number(this.nouveauQuiz?.seuil_reussite);
    return Number.isNaN(seuil) || seuil < 0 || seuil > 100;
  }

  /** L'interrupteur du quiz est-il en cours d'appel ? */
  get quizEnBascule(): boolean {
    return this.quizId !== null && this.bascule === `quiz-${this.quizId}`;
  }

  /** Échap ferme la modale. */
  @HostListener('document:keydown.escape')
  surEchap(): void {
    if (this.afficher) this.fermer.emit();
  }
}
