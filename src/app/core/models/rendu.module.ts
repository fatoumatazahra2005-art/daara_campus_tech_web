export type StatutRendu = 'A_FAIRE' | 'RENDU' | 'A_REPRENDRE' | 'CORRIGE' | 'EN_RETARD';
export type VueRendus = 'a_affecter' | 'en_correction' | 'a_reprendre' | 'en_retard' | 'corriges' | 'a_faire' | 'tous';

export interface RenduAdmin {
  id: number;
  statut: StatutRendu | null;
  en_retard: boolean;
  date_attribution: string | null;
  date_limite: string | null;
  date_rendu: string | null;
  lien_github: string | null;
  note: number | null;
  commentaire: string | null;
  projet: {
    id: number;
    titre: string;
    note_minimale: number | null;
    parcours: { id: number; titre: string } | null;
  } | null;
  apprenant: { id: number; nom: string; prenom: string; email: string } | null;
  correcteur: { id: number; nom: string; specialite: string | null } | null;
}

export interface PageRendus {
  data: RenduAdmin[];
  current_page: number;
  last_page: number;
  total: number;
  compteurs: Record<VueRendus, number>;
}

export interface SuggestionCorrecteur {
  id: number;
  nom: string;
  email: string | null;
  specialite: string | null;
  charge: number;
  est_auteur: boolean;
  specialite_correspond: boolean;
  est_correcteur_actuel: boolean;
}

export const STATUTS_RENDU: Record<StatutRendu, { libelle: string; couleur: string; fond: string }> = {
  A_FAIRE: { libelle: 'À faire', couleur: '#5B4D86', fond: '#EFEDF4' },
  RENDU: { libelle: 'Rendu', couleur: '#2B5FC4', fond: '#E8F0FE' },
  A_REPRENDRE: { libelle: 'À reprendre', couleur: '#9A6400', fond: '#FFF6E0' },
  CORRIGE: { libelle: 'Corrigé', couleur: '#157A52', fond: '#E6F7F0' },
  EN_RETARD: { libelle: 'En retard', couleur: '#B42328', fond: '#FDECEC' },
};
