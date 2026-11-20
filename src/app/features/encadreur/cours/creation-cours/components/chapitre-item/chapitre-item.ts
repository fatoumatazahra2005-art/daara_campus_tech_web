import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIcon } from '@angular/material/icon';
import { Chapitre } from '../../../../../../core/models/chapitre.model';

@Component({
  selector: 'app-chapitre-item',
  standalone: true,
  imports: [FormsModule, MatIcon],
  templateUrl: './chapitre-item.html',
  styleUrl: './chapitre-item.css',
})
export class ChapitreItem {

  // Informations du chapitre
  @Input({ required: true }) chapitre!: Chapitre;

  // Nombre de contenus du chapitre
  @Input() nombreContenus = 0;

  // État d'ouverture du chapitre
  @Input() estOuvert = false;

  // État de modification
  @Input() estEnModification = false;

  // Données utilisées dans le formulaire
  @Input() chapitreModifie = {
    titre: '',
    objectif: '',
    prerequis: '',
    duree_estimee: 0,
    xp_recompense: 0
  };

  // Événements envoyés au parent
  @Output() basculer = new EventEmitter<number>();
  @Output() ajouterContenu = new EventEmitter<number>();
  @Output() modifier = new EventEmitter<Chapitre>();
  @Output() supprimer = new EventEmitter<number>();
  @Output() gererQuiz = new EventEmitter<number>();
  @Output() enregistrerModification = new EventEmitter<void>();
  @Output() annulerModification = new EventEmitter<void>();
}
