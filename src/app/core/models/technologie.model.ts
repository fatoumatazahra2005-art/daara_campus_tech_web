export interface Technologie {
  id: number;
  nom: string;
  icone: string | null;
  actif: boolean;
  description: string | null;
  cours_count?: number;
  created_at?: string;
  updated_at?: string;
}

export interface DonneesTechnologie {
  nom: string;
  description: string | null;
  icone: string | null;
  actif: boolean;
}
