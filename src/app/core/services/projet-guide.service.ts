
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import {
  CreerProjetGuideRequest,
  ProjetGuideRequest,
  ProjetGuideResponse,
} from '../models/projet-guide.model';

import {
  EtapeRequest,
  EtapeProjetGuideResponse,
  ReordonnerEtapesRequest,
} from '../models/etape-projet-guide.model';

import { environment } from '../../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class ProjetGuideService {

  private readonly apiUrl = `${environment.apiUrl}/encadreur`;

  constructor(private http: HttpClient) {}

  // Créer un projet guidé
  creerProjet(
    coursId: number,
    donnees: CreerProjetGuideRequest
  ): Observable<ProjetGuideResponse> {
    return this.http.post<ProjetGuideResponse>(
      `${this.apiUrl}/cours/${coursId}/projets-guides`,
      donnees
    );
  }

  // Modifier un projet guidé
  modifierProjet(
    projetId: number,
    donnees: Partial<ProjetGuideRequest>
  ): Observable<ProjetGuideResponse> {
    return this.http.put<ProjetGuideResponse>(
      `${this.apiUrl}/projets-guides/${projetId}`,
      donnees
    );
  }

  // Supprimer un projet guidé
  supprimerProjet(projetId: number): Observable<any> {
    return this.http.delete<any>(
      `${this.apiUrl}/projets-guides/${projetId}`
    );
  }

  // Ajouter une étape
  ajouterEtape(
    projetId: number,
    donnees: EtapeRequest
  ): Observable<EtapeProjetGuideResponse> {
    return this.http.post<EtapeProjetGuideResponse>(
      `${this.apiUrl}/projets-guides/${projetId}/etapes`,
      donnees
    );
  }

  // Modifier une étape
  modifierEtape(
    etapeId: number,
    donnees: Partial<EtapeRequest>
  ): Observable<EtapeProjetGuideResponse> {
    return this.http.put<EtapeProjetGuideResponse>(
      `${this.apiUrl}/etapes/${etapeId}`,
      donnees
    );
  }

  // Supprimer une étape
  supprimerEtape(etapeId: number): Observable<void> {
    return this.http.delete<void>(
      `${this.apiUrl}/etapes/${etapeId}`
    );
  }
  // Activer un projet guidé
  activerProjetGuide(projetId: number): Observable<any> {
    return this.http.patch(
      `${this.apiUrl}/projets-guides/${projetId}/activer`,
      {}
    );
  }

// Désactiver un projet guidé
  desactiverProjetGuide(projetId: number): Observable<any> {
    return this.http.patch(
      `${this.apiUrl}/projets-guides/${projetId}/desactiver`,
      {}
    );
  }

// Activer une étape
  activerEtape(etapeId: number): Observable<any> {
    return this.http.patch(
      `${this.apiUrl}/etapes/${etapeId}/activer`,
      {}
    );
  }

// Désactiver une étape
  desactiverEtape(etapeId: number): Observable<any> {
    return this.http.patch(
      `${this.apiUrl}/etapes/${etapeId}/desactiver`,
      {}
    );
  }
  // Réorganiser les étapes d'un projet guidé
  reordonnerEtapes(
    projetId: number,
    donnees: ReordonnerEtapesRequest
  ): Observable<any> {
    return this.http.patch(
      `${this.apiUrl}/projets-guides/${projetId}/etapes/reordonner`,
      donnees
    );
  }
}
