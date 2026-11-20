export interface ProjetGuide {
  id: number;
  titre: string;
  description: string | null;
  image_resultat: string | null;
  etapes: EtapeProjetGuide[];
}

export interface EtapeProjetGuide {
  id: number;
  ordre: number;
  consigne: string;
  code_depart: string | null;
  tests_attendus: string | null;
  chapitre_id: number;
  chapitre?: {
    id: number;
    titre: string;
  };
}

export interface ProjetGuideRequest {
  titre: string;
  description?: string | null;
  image_resultat?: string | null;
}

export interface ProjetGuideResponse {
  data: ProjetGuide;
}

export interface EtapeProjetGuideResponse {
  data: EtapeProjetGuide;
}
