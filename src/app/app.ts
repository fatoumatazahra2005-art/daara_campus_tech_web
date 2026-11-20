import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { EditeurCodeComponent } from './shared/editeur-code/editeur-code';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, EditeurCodeComponent],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  protected readonly title = signal('dara_campus_tech_web');
}
