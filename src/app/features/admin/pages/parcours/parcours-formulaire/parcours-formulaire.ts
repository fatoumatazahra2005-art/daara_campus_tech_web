import { Component, HostListener, OnInit, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { MatIcon } from '@angular/material/icon';
import { finalize } from 'rxjs';

import { messageErreur as texteErreur } from '../../../../../core/interceptors/error.interceptor';
import { Parcours } from '../../../../../core/models/parcours.model';
import { ParcoursAdminService } from '../../../../../core/services/parcours-admin';

const TYPES_IMAGE = ['image/jpeg', 'image/png', 'image/webp'];
const TAILLE_MAX = 2 * 1024 * 1024;

@Component({
  selector: 'app-parcours-formulaire',
  standalone: true,
  imports: [FormsModule, MatIcon],
  templateUrl: './parcours-formulaire.html',
  styleUrl: './parcours-formulaire.css',
})
export class ParcoursFormulaire implements OnInit {
  private service = inject(ParcoursAdminService);

  /** null = création. */
  parcours = input<Parcours | null>(null);
  enregistre = output<Parcours>();
  ferme = output<void>();

  titre = '';
  description = '';
  private fichier: File | null = null;
  apercu = signal<string | null>(null);

  erreurs = signal<Record<string, string>>({});
  erreurGenerale = signal('');
  enregistrement = signal(false);

  ngOnInit(): void {
    const p = this.parcours();
    if (p) {
      this.titre = p.titre;
      this.description = p.description ?? '';
      this.apercu.set(p.image);
    }
  }

  @HostListener('document:keydown.escape')
  fermer(): void {
    if (!this.enregistrement()) this.ferme.emit();
  }

  choisirImage(evenement: Event): void {
    const champ = evenement.target as HTMLInputElement;
    const fichier = champ.files?.[0];
    champ.value = '';
    if (!fichier) return;

    if (!TYPES_IMAGE.includes(fichier.type)) {
      this.erreurs.update((e) => ({ ...e, image: 'Format accepté : JPEG, PNG ou WEBP.' }));
      return;
    }
    if (fichier.size > TAILLE_MAX) {
      this.erreurs.update((e) => ({ ...e, image: "L'image ne doit pas dépasser 2 Mo." }));
      return;
    }

    this.fichier = fichier;
    this.effacer('image');
    const lecteur = new FileReader();
    lecteur.onload = () => this.apercu.set(lecteur.result as string);
    lecteur.readAsDataURL(fichier);
  }

  annulerImage(): void {
    this.fichier = null;
    this.apercu.set(this.parcours()?.image ?? null);
  }

  aNouvelleImage(): boolean {
    return this.fichier !== null;
  }

  effacer(champ: string): void {
    if (!this.erreurs()[champ]) return;
    const copie = { ...this.erreurs() };
    delete copie[champ];
    this.erreurs.set(copie);
  }

  enregistrer(): void {
    const titre = this.titre.trim().replace(/\s+/g, ' ');
    if (!titre) {
      this.erreurs.set({ titre: 'Le titre est obligatoire.' });
      return;
    }

    const donnees = new FormData();
    donnees.append('titre', titre);
    donnees.append('description', this.description.trim());
    if (this.fichier) donnees.append('image', this.fichier);

    const p = this.parcours();
    const requete = p ? this.service.modifier(p.id, donnees) : this.service.creer(donnees);

    this.erreurGenerale.set('');
    this.enregistrement.set(true);
    requete.pipe(finalize(() => this.enregistrement.set(false))).subscribe({
      next: (resultat) => this.enregistre.emit(resultat),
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
