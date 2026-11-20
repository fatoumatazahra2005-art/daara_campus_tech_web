import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIcon } from '@angular/material/icon';

export type TypeQuestion = 'VRAI_FAUX' | 'CHOIX_UNIQUE' | 'CHOIX_MULTIPLE';

export interface PropositionEnSaisie {
  id: number | null;
  texte: string;
  est_correcte: boolean;
}

export interface QuestionEnSaisie {
  enonce: string;
  type: TypeQuestion | string;
  points: number;
  explication: string;
  propositions: PropositionEnSaisie[];
}

@Component({
  selector: 'app-question-form',
  standalone: true,
  imports: [FormsModule, MatIcon],
  templateUrl: './question-form.html',
  styleUrl: './question-form.css',
})
export class QuestionFormComponent {
  @Input({ required: true }) nouvelleQuestion!: QuestionEnSaisie;
  @Input() questionEnModificationId: number | null = null;
  @Input() enregistrementQuestion = false;

  @Output() changerType = new EventEmitter<string>();
  @Output() ajouterProposition = new EventEmitter<void>();
  @Output() supprimerProposition = new EventEmitter<number>();
  @Output() selectionnerBonneReponse = new EventEmitter<number>();
  @Output() annuler = new EventEmitter<void>();
  @Output() enregistrer = new EventEmitter<void>();

  readonly types: { valeur: TypeQuestion; libelle: string; icone: string; aide: string }[] = [
    { valeur: 'CHOIX_UNIQUE', libelle: 'Choix unique', icone: 'radio_button_checked', aide: 'Une seule bonne réponse' },
    { valeur: 'CHOIX_MULTIPLE', libelle: 'Choix multiple', icone: 'check_box', aide: 'Au moins 3 propositions, une ou plusieurs justes' },
    { valeur: 'VRAI_FAUX', libelle: 'Vrai / Faux', icone: 'rule', aide: 'Deux propositions : Vrai et Faux' },
  ];

  /** Lettre affichée devant chaque proposition (A, B, C…). */
  readonly lettres = 'ABCDEFGHIJ';

  get estModification(): boolean {
    return this.questionEnModificationId !== null;
  }

  get estVraiFaux(): boolean {
    return this.nouvelleQuestion.type === 'VRAI_FAUX';
  }

  get estMultiple(): boolean {
    return this.nouvelleQuestion.type === 'CHOIX_MULTIPLE';
  }

  get nombreCorrectes(): number {
    return this.nouvelleQuestion.propositions.filter((p) => p.est_correcte).length;
  }

  /**
   * Règles RG23 vérifiées avant l'envoi :
   * énoncé, au moins 2 propositions renseignées, au moins une correcte ;
   * Vrai/Faux et Choix unique : exactement une correcte.
   */
  get problemes(): string[] {
    const q = this.nouvelleQuestion;
    const liste: string[] = [];
    const total = q.propositions.length;
    const correctes = this.nombreCorrectes;

    if (!q.enonce?.trim()) liste.push('Saisissez l’énoncé de la question.');
    if (q.propositions.some((p) => !p.texte?.trim())) liste.push('Toutes les propositions doivent être remplies.');
    if (correctes === 0) liste.push('Indiquez au moins une bonne réponse.');

    if (this.estMultiple) {
      if (total < 3) liste.push('Une question à choix multiple doit avoir au moins 3 propositions.');
      if (total > 0 && correctes === total) liste.push('Au moins une proposition doit être fausse.');
    } else {
      if (total < 2) liste.push('Ajoutez au moins 2 propositions.');
      if (correctes > 1) liste.push('Une seule bonne réponse est autorisée pour ce type.');
    }

    if (!q.points || q.points < 1) liste.push('La question doit valoir au moins 1 point.');

    return liste;
  }

  choisirType(type: TypeQuestion): void {
    if (type !== this.nouvelleQuestion.type) {
      this.changerType.emit(type);
    }
  }

  /** Choix unique et Vrai/Faux : une seule bonne réponse ; Choix multiple : on coche/décoche. */
  basculerCorrecte(index: number): void {
    if (this.estMultiple) {
      const proposition = this.nouvelleQuestion.propositions[index];
      proposition.est_correcte = !proposition.est_correcte;
    } else {
      this.selectionnerBonneReponse.emit(index);
    }
  }

  valider(): void {
    if (this.problemes.length === 0) {
      this.enregistrer.emit();
    }
  }
}
