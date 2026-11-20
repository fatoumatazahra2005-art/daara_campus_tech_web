
export interface Quiz {
  id: number;
  chapitre_id: number;
  titre: string;
  mode: 'ENTRAINEMENT' | 'EVALUATION';
  duree_limite: number | null;
  seuil_reussite: number;
  xp_bonus: number;
  questions?: any[];
  created_at?: string;
  updated_at?: string;
}

export interface QuizRequest {
  titre: string;
  mode: 'ENTRAINEMENT' | 'EVALUATION';
  duree_limite: number | null;
  seuil_reussite: number;
  xp_bonus: number;
}
