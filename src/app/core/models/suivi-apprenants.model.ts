export type StatutInscription = 'EN_COURS' | 'TERMINEE' | 'ABANDONNEE';

export interface ResumeCours {
  id: number;
  titre: string;
  statut: string | null;
  inscrits: number;
  en_cours: number;
  termines: number;
  abandons: number;
  progression_moyenne: number;
}

export interface InscriptionSuivie {
  id: number;
  apprenant: { id: number; nom: string; email: string } | null;
  cours: { id: number; titre: string | null };
  statut: StatutInscription | string | null;
  progression: number;
  date_inscription: string | null;
  derniere_activite: string | null;
  nb_chapitres_termines: number;
  nb_chapitres: number;
  inactif: boolean;
}

export interface ChapitreSuivi {
  id: number;
  titre: string;
  module: string | null;
  ouvert: boolean;
  termine: boolean;
  date_fin: string | null;
  quiz: {
    titre: string;
    mode: string | null;
    seuil: number;
    tentatives: number;
    meilleur_score: number | null;
    reussi: boolean;
  } | null;
}

export interface DetailInscription extends InscriptionSuivie {
  chapitres: ChapitreSuivi[];
}

export interface PageSuivi {
  data: InscriptionSuivie[];
  meta: { current_page: number; last_page: number; total: number };
  resume: ResumeCours[];
}

export interface FiltresSuivi {
  page?: number;
  cours_id?: number | null;
  statut?: StatutInscription | null;
  recherche?: string;
}
