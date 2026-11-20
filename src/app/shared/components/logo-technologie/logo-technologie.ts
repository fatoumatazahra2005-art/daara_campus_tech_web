import { Component, computed, input, signal } from '@angular/core';

import { logoTechnologie } from '../../../core/utils/logo-technologie';

export interface TechnologieLogo {
  nom: string;
  icone?: string | null;
}

/** Logo d'une technologie : URL saisie par l'admin, sinon logo officiel ; repli sur les initiales. */
@Component({
  selector: 'app-logo-technologie',
  standalone: true,
  template: `
    <span class="logo" [class.pastille]="pastille()" [title]="nom() ?? ''"
          [style.width.px]="cote()" [style.height.px]="cote()">
      @if (url() && !erreur()) {
        <img [src]="url()" [alt]="nom() ?? ''" loading="lazy" (error)="erreur.set(true)"
             [style.width.px]="taille()" [style.height.px]="taille()" />
      } @else {
        <span class="initiales" [style.font-size.px]="taille() * 0.42">{{ initiales() }}</span>
      }
    </span>
  `,
  styles: [`
    :host { display: inline-flex; flex-shrink: 0; }
    .logo { display: inline-flex; align-items: center; justify-content: center; }
    .pastille { border-radius: 999px; background: #fff; box-shadow: 0 2px 8px rgb(43 26 94 / 0.18); }
    img { object-fit: contain; }
    .initiales {
      width: 100%; height: 100%; display: inline-flex; align-items: center; justify-content: center;
      border-radius: 30%; background: #ede4fb; color: #6d3fc0; font-weight: 900;
    }
  `],
})
export class LogoTechnologieComponent {
  readonly nom = input<string | null | undefined>(null);
  readonly icone = input<string | null | undefined>(null);
  /** Taille du logo, en pixels. */
  readonly taille = input(24);
  /** Pastille blanche ronde autour du logo (lisible sur une image). */
  readonly pastille = input(false);

  readonly erreur = signal(false);
  readonly url = computed(() => logoTechnologie(this.nom(), this.icone()));
  readonly cote = computed(() => (this.pastille() ? Math.round(this.taille() * 1.6) : this.taille()));
  readonly initiales = computed(() => {
    const mot = (this.nom() ?? '?').trim().split(/\s+/)[0] ?? '?';
    return mot.slice(0, 2).toUpperCase() || '?';
  });
}

/** Plusieurs logos côte à côte (technologies d'un parcours), avec « +n » au-delà de max. */
@Component({
  selector: 'app-logos-technologies',
  standalone: true,
  imports: [LogoTechnologieComponent],
  template: `
    <span class="logos">
      @for (t of visibles(); track t.nom) {
        <app-logo-technologie [nom]="t.nom" [icone]="t.icone" [taille]="taille()" [pastille]="true" />
      }
      @if (reste() > 0) { <span class="reste">+{{ reste() }}</span> }
    </span>
  `,
  styles: [`
    :host { display: inline-flex; }
    .logos { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 0.35rem; }
    .reste {
      padding: 0.15rem 0.5rem; border-radius: 999px; background: #ede4fb;
      color: #6d3fc0; font-size: 0.75rem; font-weight: 800;
    }
  `],
})
export class LogosTechnologiesComponent {
  readonly technologies = input<TechnologieLogo[] | null | undefined>([]);
  readonly taille = input(20);
  readonly max = input(5);

  readonly visibles = computed(() => (this.technologies() ?? []).slice(0, this.max()));
  readonly reste = computed(() => Math.max(0, (this.technologies() ?? []).length - this.max()));
}
