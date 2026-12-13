import { EtapeProjetGuide, EtapeRequest } from './etape-projet-guide.model';

export interface ProjetGuide {
  id: number;
  titre: string;
  description: string | null;
  image_resultat: string | null;
  actif: boolean;
  etapes: EtapeProjetGuide[];
}

export interface ProjetGuideRequest {
  titre: string;
  description?: string | null;
  image_resultat?: string | null;
}
export interface CreerProjetGuideRequest extends ProjetGuideRequest {
  etapes: EtapeRequest[];
}

export interface ProjetGuideResponse {
  data: ProjetGuide;
}
