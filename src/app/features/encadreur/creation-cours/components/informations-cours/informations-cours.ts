import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIcon } from '@angular/material/icon';

import { Technologie } from '../../../../../core/models/technologie.model';

export interface InformationsCoursData {
  titre: string;
  description: string;
  niveau: string;
  langue: string;
  est_certifiant: boolean;
  technologie_id: number | null;
}

@Component({
  selector: 'app-informations-cours',
  standalone: true,
  imports: [FormsModule, MatIcon],
  templateUrl: './informations-cours.html',
  styleUrl: './informations-cours.css',
})
export class InformationsCoursComponent {
  @Input({ required: true }) cours!: InformationsCoursData;
  @Input() technologies: Technologie[] = [];
  @Input() chargementTechnologies = false;
  @Input() enregistrementEnCours = false;
  @Input() apercuImage: string | null = null;
  @Input() coursCree = false;

  @Output() sauvegarder = new EventEmitter<void>();
  @Output() imageSelectionnee = new EventEmitter<Event>();
  @Output() modifier = new EventEmitter<void>();
  @Output() supprimer = new EventEmitter<void>();

  /** Longueur maximale du titre (VARCHAR(150) dans la base). */
  readonly titreMax = 150;

  readonly niveaux = [
    { valeur: 'DEBUTANT', libelle: 'Débutant', description: 'Aucune connaissance requise', barres: 1 },
    { valeur: 'INTERMEDIAIRE', libelle: 'Intermédiaire', description: 'Bases déjà acquises', barres: 2 },
    { valeur: 'AVANCE', libelle: 'Avancé', description: 'Pour approfondir', barres: 3 },
  ];

  /** Valeurs en minuscules, comme la valeur par défaut de creation-cours.ts. */
  readonly langues = [
    { valeur: 'fr', libelle: 'Français' },
    { valeur: 'en', libelle: 'Anglais' },
  ];

  /** Comparaison insensible à la casse ('FR' renvoyé par l'API = 'fr'). */
  estLangue(valeur: string): boolean {
    return (this.cours.langue ?? '').toLowerCase() === valeur;
  }

  /** Liste des champs obligatoires et de leur état. */
  get champsObligatoires(): { libelle: string; ok: boolean }[] {
    return [
      { libelle: 'Titre', ok: !!this.cours.titre?.trim() },
      { libelle: 'Description', ok: !!this.cours.description?.trim() },
      { libelle: 'Technologie', ok: this.cours.technologie_id !== null },
      { libelle: 'Niveau', ok: !!this.cours.niveau },
      { libelle: 'Langue', ok: !!this.cours.langue },
    ];
  }

  get formulaireValide(): boolean {
    return this.champsObligatoires.every((c) => c.ok);
  }

  valider(): void {
    if (!this.formulaireValide) return;
    this.coursCree ? this.modifier.emit() : this.sauvegarder.emit();
  }
}
