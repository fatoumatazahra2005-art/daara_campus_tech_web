import { Component, HostListener, OnInit, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { MatIcon } from '@angular/material/icon';
import { finalize } from 'rxjs';

import { messageErreur as texteErreur } from '../../../../../core/interceptors/error.interceptor';
import { DonneesProjet, ProjetParcours } from '../../../../../core/models/parcours.model';
import { ParcoursAdminService } from '../../../../../core/services/parcours-admin';

@Component({
  selector: 'app-projet-formulaire',
  standalone: true,
  imports: [FormsModule, MatIcon],
  templateUrl: './projet-formulaire.html',
  styleUrl: './projet-formulaire.css',
})
export class ProjetFormulaire implements OnInit {
  private service = inject(ParcoursAdminService);

  parcoursId = input.required<number>();
  /** null = création. */
  projet = input<ProjetParcours | null>(null);

  enregistre = output<void>();
  ferme = output<void>();

  f: DonneesProjet = { titre: '', consigne: '', delai_jours: 14, note_minimale: 10 };

  erreurs = signal<Record<string, string>>({});
  erreurGenerale = signal('');
  enregistrement = signal(false);

  readonly delaisRapides = [7, 14, 30];

  ngOnInit(): void {
    const p = this.projet();
    if (p) {
      this.f = {
        titre: p.titre,
        consigne: p.consigne,
        delai_jours: p.delai_jours,
        note_minimale: Number(p.note_minimale ?? 10),
      };
    }
  }

  @HostListener('document:keydown.escape')
  fermer(): void {
    if (!this.enregistrement()) this.ferme.emit();
  }

  effacer(champ: string): void {
    if (!this.erreurs()[champ]) return;
    const copie = { ...this.erreurs() };
    delete copie[champ];
    this.erreurs.set(copie);
  }

  private valider(): boolean {
    const e: Record<string, string> = {};
    if (!this.f.titre.trim()) e['titre'] = 'Le titre est obligatoire.';
    if (this.f.consigne.trim().length < 20) e['consigne'] = 'Décrivez la consigne (20 caractères minimum).';
    if (!Number.isInteger(+this.f.delai_jours) || +this.f.delai_jours < 1 || +this.f.delai_jours > 365) {
      e['delai_jours'] = 'Entre 1 et 365 jours.';
    }
    if (+this.f.note_minimale < 0 || +this.f.note_minimale > 20 || this.f.note_minimale === null) {
      e['note_minimale'] = 'Entre 0 et 20.';
    }
    this.erreurs.set(e);
    return Object.keys(e).length === 0;
  }

  enregistrer(): void {
    this.erreurGenerale.set('');
    if (!this.valider()) return;

    const donnees: DonneesProjet = {
      titre: this.f.titre.trim().replace(/\s+/g, ' '),
      consigne: this.f.consigne.trim(),
      delai_jours: +this.f.delai_jours,
      note_minimale: +this.f.note_minimale,
    };

    const p = this.projet();
    const requete = p
      ? this.service.modifierProjet(p.id, donnees)
      : this.service.creerProjet(this.parcoursId(), donnees);

    this.enregistrement.set(true);
    requete.pipe(finalize(() => this.enregistrement.set(false))).subscribe({
      next: () => this.enregistre.emit(),
      error: (err: HttpErrorResponse) => {
        const champs = err.error?.errors as Record<string, string[]> | undefined;
        if (err.status === 422 && champs) {
          this.erreurs.set(Object.fromEntries(Object.entries(champs).map(([k, v]) => [k, v[0]])));
        } else {
          this.erreurGenerale.set(texteErreur(err));
        }
      },
    });
  }
}
