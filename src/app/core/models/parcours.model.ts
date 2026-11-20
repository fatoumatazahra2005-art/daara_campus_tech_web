export type StatutParcours = 'BROUILLON' | 'PUBLIE' | 'ARCHIVE';

export interface CoursDuParcours {
  id: number;
  titre: string;
  image_couverture: string | null;
  statut: string | null;
  niveau: string | null;
  technologie: { id: number; nom: string } | null;
  ordre: number;
  obligatoire: boolean;
}

export interface ProjetParcours {
  id: number;
  titre: string;
  consigne: string;
  delai_jours: number;
  note_minimale: number | null;
  rendus_count?: number;
  actif?: boolean;
}

export interface DonneesProjet {
  titre: string;
  consigne: string;
  delai_jours: number;
  note_minimale: number;
}

export interface Parcours {
  id: number;
  titre: string;
  description: string | null;
  image: string | null;
  statut: StatutParcours | null;
  date_creation: string | null;
  cours_count?: number;
  projets_count?: number;
  inscriptions_count?: number;
  cours?: CoursDuParcours[];
  projets?: ProjetParcours[];
  technologies?: { id: number; nom: string; icone?: string | null }[];
}

export interface PageParcours {
  data: Parcours[];
  current_page: number;
  last_page: number;
  total: number;
}

export const STATUTS_PARCOURS: Record<StatutParcours, { libelle: string; icone: string; couleur: string; fond: string }> = {
  BROUILLON: { libelle: 'Brouillon', icone: 'edit_note', couleur: '#5B4D86', fond: '#EFEDF4' },
  PUBLIE: { libelle: 'Publié', icone: 'public', couleur: '#157A52', fond: '#E6F7F0' },
  ARCHIVE: { libelle: 'Archivé', icone: 'inventory_2', couleur: '#C2410C', fond: '#FFF1E3' },
};

/** Le statut arrive en texte (« PUBLIE ») ou en CodeList ({ value }). */
export function statutParcours(p: Parcours | null | undefined): StatutParcours | null {
  const brut = p?.statut as unknown;
  const v = typeof brut === 'string' ? brut : (brut as { value?: string } | null)?.value;
  return (v && v in STATUTS_PARCOURS ? v : null) as StatutParcours | null;
}
