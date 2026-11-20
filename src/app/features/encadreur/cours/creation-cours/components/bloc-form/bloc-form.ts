import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIcon } from '@angular/material/icon';



import { EditeurRicheComponent } from '../../../../../../shared/components/editeur-riche/editeur-riche.component';
import { EditeurCodeComponent } from '../../../../../../shared/editeur-code/editeur-code';

export type TypeBloc = 'TEXTE' | 'IMAGE' | 'CODE';

export interface FormulaireBloc {
  type_bloc: TypeBloc;
  contenu: string;
  url_image: string;
  alt: string;
  code: string;
  langage: string;
}

@Component({
  selector: 'app-bloc-form',
  standalone: true,
  imports: [FormsModule, MatIcon, EditeurRicheComponent, EditeurCodeComponent],
  templateUrl: './bloc-form.html',
  styleUrl: './bloc-form.css',
})
export class BlocFormComponent {
  @Input({ required: true }) formulaireBloc!: FormulaireBloc;
  @Input() blocEnModification: number | null = null;
  @Input() enregistrementBloc = false;

  @Output() annuler = new EventEmitter<void>();
  @Output() enregistrer = new EventEmitter<void>();
  @Output() modifier = new EventEmitter<void>();

  readonly types: { valeur: TypeBloc; libelle: string; description: string; icone: string }[] = [
    { valeur: 'TEXTE', libelle: 'Texte', description: 'Explications, titres, listes', icone: 'notes' },
    { valeur: 'IMAGE', libelle: 'Image', description: 'Schéma, capture d’écran', icone: 'image' },
    { valeur: 'CODE', libelle: 'Code', description: 'Code ou commandes à copier', icone: 'code' },
  ];

  /** Langages proposés (le langage sert à la coloration syntaxique). */
  readonly langages = [
    { valeur: 'html', libelle: 'HTML' },
    { valeur: 'css', libelle: 'CSS' },
    { valeur: 'javascript', libelle: 'JavaScript' },
    { valeur: 'php', libelle: 'PHP' },
    { valeur: 'java', libelle: 'Java' },
    { valeur: 'sql', libelle: 'SQL' },
    { valeur: 'dart', libelle: 'Dart' },
    { valeur: 'bash', libelle: 'Terminal' },
  ];

  get estModification(): boolean {
    return this.blocEnModification !== null;
  }

  /** Le type ne peut plus changer une fois le bloc créé (le backend le refuse). */
  choisirType(type: TypeBloc): void {
    if (!this.estModification) {
      this.formulaireBloc.type_bloc = type;
    }
  }

  valider(): void {
    this.estModification ? this.modifier.emit() : this.enregistrer.emit();
  }
}
