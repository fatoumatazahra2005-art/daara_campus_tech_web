import { Component, EventEmitter, Input, Output, signal } from '@angular/core';
import { MatIcon } from '@angular/material/icon';
import { Bloc } from '../../../../../../core/models/bloc.model';

@Component({
  selector: 'app-bloc-item',
  standalone: true,
  imports: [MatIcon],
  templateUrl: './bloc-item.html',
  styleUrl: './bloc-item.css',
})
export class BlocItem {
  @Input({ required: true }) bloc!: Bloc;

  @Output() modifier = new EventEmitter<Bloc>();
  @Output() supprimer = new EventEmitter<number>();

  /** Affiche « Copié ! » pendant 2 secondes après la copie du code. */
  readonly copie = signal(false);

  /** Libellé et icône du type de bloc. */
  get typeInfo(): { libelle: string; icone: string } {
    switch (this.bloc.type_bloc) {
      case 'IMAGE':
        return { libelle: 'Image', icone: 'image' };
      case 'CODE':
        return { libelle: `Code · ${this.bloc.langage ?? ''}`, icone: 'code' };
      default:
        return { libelle: 'Texte', icone: 'notes' };
    }
  }

  copierCode(): void {
    if (!this.bloc.code) return;

    navigator.clipboard.writeText(this.bloc.code).then(() => {
      this.copie.set(true);
      setTimeout(() => this.copie.set(false), 2000);
    });
  }
}
