import { CodeList } from './utilisateur.model';

export type StatutCours = 'BROUILLON' | 'EN_ATTENTE_VALIDATION' | 'PUBLIE' | 'REFUSE' | 'ARCHIVE';

export interface Cours {
  id: number;
  titre: string;
  description: string;
  niveau: string;
  langue: string;
  est_certifiant: boolean;
  image_couverture: string | null;
  statut: CodeList<StatutCours>;
  motif_refus: string | null;
  date_creation: string;
  date_publication: string | null;
  updated_at?: string;
  a_relire?: boolean;
  modifie_le?: string | null;
  technologie: {
    id: number;
    nom: string;
    icone?: string | null;
  };

  auteur: {
    id: number;
    nom: string;
  };
}

/** Réponse de liste de l'API ({ data: [...] }). */
export interface ListeCours {
  data: Cours[];
}

/** Libellé, classes Tailwind et icône Material de chaque statut (palette Dara). */
export const STATUTS_COURS: Record<StatutCours, { libelle: string; classes: string; icone: string }> = {
  BROUILLON: { libelle: 'Brouillon', classes: 'bg-dara-primary-light text-dara-primary', icone: 'edit_note' },
  EN_ATTENTE_VALIDATION: { libelle: 'En attente', classes: 'bg-dara-warning/15 text-dara-accent-text', icone: 'hourglass_top' },
  PUBLIE: { libelle: 'Publié', classes: 'bg-dara-success/15 text-dara-success', icone: 'check_circle' },
  REFUSE: { libelle: 'Refusé', classes: 'bg-dara-error/10 text-dara-error', icone: 'cancel' },
  ARCHIVE: { libelle: 'Archivé', classes: 'bg-dara-neutral/15 text-dara-neutral', icone: 'inventory_2' },
};
