export type StatutRendu = 'A_FAIRE' | 'RENDU' | 'A_REPRENDRE' | 'CORRIGE' | 'EN_RETARD';
export type VueCorrections = 'a_corriger' | 'a_reprendre' | 'corriges' | 'tous';

export interface RenduACorriger {
  id: number;
  statut: StatutRendu | null;
  date_attribution: string | null;
  date_limite: string | null;
  date_rendu: string | null;
  rendu_en_retard: boolean;
  lien_github: string | null;
  note: number | null;
  commentaire: string | null;
  projet: {
    id: number;
    titre: string;
    consigne: string;
    delai_jours: number;
    note_minimale: number | null;
    parcours: { id: number; titre: string } | null;
  } | null;
  apprenant: { prenom: string; nom: string } | null;
}

export interface PageCorrections {
  data: RenduACorriger[];
  current_page: number;
  last_page: number;
  total: number;
  compteurs: Partial<Record<VueCorrections, number>>;
}
