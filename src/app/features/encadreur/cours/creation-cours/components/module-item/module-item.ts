import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIcon } from '@angular/material/icon';

import { Module } from '../../../../../../core/models/module.model';

@Component({
  selector: 'app-module-item',
  standalone: true,
  imports: [FormsModule, MatIcon],
  templateUrl: './module-item.html',
  styleUrl: './module-item.css'
})
export class ModuleItemComponent {

  @Input({ required: true }) module!: Module;

  @Input() nombreChapitres = 0;
  @Input() estOuvert = false;
  @Input() estEnModification = false;
  @Input() enregistrementEnCours = false;

  @Input() moduleModifie = {
    titre: '',
    description: ''
  };

  @Output() basculer = new EventEmitter<number>();
  @Output() ajouterChapitre = new EventEmitter<number>();
  @Output() modifier = new EventEmitter<Module>();
  @Output() supprimer = new EventEmitter<number>();
  @Output() enregistrerModification = new EventEmitter<number>();
  @Output() annulerModification = new EventEmitter<void>();
}
