import { Component, HostListener, input, output } from '@angular/core';
import { MatIcon } from '@angular/material/icon';

@Component({
  selector: 'app-confirmation',
  standalone: true,
  imports: [MatIcon],
  template: `
    <div class="fond" (click)="fermer()">
      <div class="fenetre" role="dialog" aria-modal="true" (click)="$event.stopPropagation()">
        <span class="icone" [class.icone-danger]="danger()"><mat-icon>{{ icone() }}</mat-icon></span>
        <h3>{{ titre() }}</h3>
        @if (message()) { <p class="message">{{ message() }}</p> }

        <ng-content />

        <div class="actions">
          <button type="button" class="btn btn-secondaire" [disabled]="enCours()" (click)="annuler.emit()">Annuler</button>
          <button type="button" class="btn" [class.btn-danger]="danger()" [class.btn-primaire]="!danger()"
                  [disabled]="enCours() || desactive()" (click)="confirmer.emit()">
            {{ enCours() ? 'Patientez…' : libelleConfirmer() }}
          </button>
        </div>
      </div>
    </div>
  `,
  styles: `
    .fond { position: fixed; inset: 0; z-index: 60; display: flex; align-items: center; justify-content: center;
            padding: 1rem; background: rgb(43 26 94 / 0.45); }
    .fenetre { width: 100%; max-width: 28rem; padding: 1.75rem; border-radius: 24px; background: #fff;
               box-shadow: 0 24px 60px rgb(43 26 94 / 0.3); }
    .icone { width: 3.25rem; height: 3.25rem; display: inline-flex; align-items: center; justify-content: center;
             border-radius: 16px; background: #ede4fb; color: #6a2fc0; margin-bottom: 0.75rem; }
    .icone-danger { background: #fdecec; color: #e5484d; }
    h3 { font-size: 1.15rem; font-weight: 800; color: #2b1a5e; }
    .message { margin-top: 0.4rem; color: #5b4d86; font-size: 0.92rem; line-height: 1.5; }
    .actions { display: flex; justify-content: flex-end; gap: 0.6rem; margin-top: 1.5rem; }
    .btn { height: 2.6rem; padding: 0 1.2rem; border-radius: 999px; font-weight: 700; font-size: 0.9rem; }
    .btn:disabled { opacity: 0.45; cursor: not-allowed; }
    .btn-secondaire { background: #ede4fb; color: #6a2fc0; }
    .btn-primaire { background: #6a2fc0; color: #fff; }
    .btn-primaire:hover:not(:disabled) { background: #2b1a5e; }
    .btn-danger { background: #e5484d; color: #fff; }
    .btn-danger:hover:not(:disabled) { background: #c73a3f; }
  `,
})
export class Confirmation {
  titre = input.required<string>();
  message = input('');
  icone = input('help');
  libelleConfirmer = input('Confirmer');
  danger = input(false);
  enCours = input(false);
  desactive = input(false);

  confirmer = output<void>();
  annuler = output<void>();

  @HostListener('document:keydown.escape')
  fermer(): void {
    if (!this.enCours()) this.annuler.emit();
  }
}
