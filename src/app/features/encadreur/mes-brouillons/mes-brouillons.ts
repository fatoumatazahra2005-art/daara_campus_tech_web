
import { Component, inject, OnInit, signal } from '@angular/core';
import { Router } from '@angular/router';
import { CoursService } from '../../../core/services/cours';
import { Cours } from '../../../core/models/cours.model';

@Component({
  selector: 'app-mes-brouillons',
  standalone: true,
  templateUrl: './mes-brouillons.html',
  styleUrl: './mes-brouillons.css'
})
export class MesBrouillonsComponent implements OnInit {

  private coursService = inject(CoursService);
  private router = inject(Router);

  brouillons = signal<Cours[]>([]);
  chargement = signal(false);
  messageErreur = signal('');

  ngOnInit(): void {
    this.chargerBrouillons();
  }

  chargerBrouillons(): void {
    this.chargement.set(true);
    this.messageErreur.set('');

    this.coursService.getBrouillons().subscribe({
      next: (response) => {
        this.brouillons.set(response.data);
        this.chargement.set(false);
      },
      error: (error) => {
        console.error('Erreur chargement brouillons :', error);
        this.messageErreur.set(
          'Impossible de charger les brouillons.'
        );
        this.chargement.set(false);
      }
    });
  }

  reprendreCours(id: number): void {
    this.router.navigate(['/encadreur/cours', id, 'modifier']);
  }
}
