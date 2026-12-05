export interface EtapeProjetGuide {
  id: number;
  ordre: number;
  consigne: string;
  code_depart: string | null;
  tests_attendus: string | null;
  actif: boolean;
  chapitre_id: number;

  chapitre?: {
    id: number;
    titre: string;
  };
}

export interface EtapeRequest {
  consigne: string;
  code_depart?: string | null;
  tests_attendus?: string | null;
  chapitre_id: number;
}

export interface EtapeProjetGuideResponse {
  data: EtapeProjetGuide;
}
export interface ReordonnerEtapesRequest {
  etapes: {
    id: number;
    ordre: number;
  }[];
}
