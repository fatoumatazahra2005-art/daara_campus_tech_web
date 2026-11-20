export interface AuteurForum {
  id: number;
  nom: string;
  role: 'APPRENANT' | 'ENCADREUR' | 'ADMIN' | string | null;
}

export interface SujetForum {
  id: number;
  titre: string;
  contenu: string;
  date_creation: string | null;
  est_resolu: boolean;
  technologie: { id: number; nom: string } | null;
  auteur: AuteurForum | null;
  nb_messages: number;
  nb_votes: number;
  est_mon_sujet: boolean;
}

export interface MessageForum {
  id: number;
  contenu: string;
  date_envoi: string | null;
  nb_votes: number;
  a_vote: boolean;
  auteur: AuteurForum | null;
  est_mon_message: boolean;
}

export interface PageForum<T> {
  data: T[];
  meta: { current_page: number; last_page: number; total: number };
}

export interface FiltresForum {
  page?: number;
  recherche?: string;
  technologie_id?: number | null;
  est_resolu?: boolean | null;
  mes_sujets?: boolean;
}

export interface TechnologieForum {
  id: number;
  nom: string;
  actif?: boolean;
}
