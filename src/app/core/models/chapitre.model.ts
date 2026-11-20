export interface Chapitre {
  id: number;
  titre: string;
  objectif: string | null;
  prerequis: string | null;
  duree_estimee: number | null;
  xp_recompense: number;
  actif: boolean;
}

export interface ChapitreRequest {
  titre: string;
  objectif?: string;
  prerequis?: string;
  duree_estimee?: number;
  xp_recompense?: number;
}
