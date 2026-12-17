export type Periodicite = 'MENSUEL' | 'SEMESTRIEL' | 'ANNUEL';

export interface Formule {
  id: number;
  libelle: string;
  description: string | null;
  periodicite_id: number;
  periodicite: Periodicite | null;
  duree_mois: number | null;
  prix: number;
  nb_echeances_max: number | null;
  quota_hors_ligne: number | null;
  jours_essai: number | null;
  limite_chapitres_essai: number | null;
  active: boolean;
  abonnements_count?: number;
  periodes_count?: number;
}

export interface DonneesFormule {
  libelle: string;
  description: string | null;
  periodicite: Periodicite;
  prix: number;
  nb_echeances_max: number;
  quota_hors_ligne: number | null;
  jours_essai: number | null;
  limite_chapitres_essai: number | null;
  active: boolean;
}

export const PERIODICITES: Record<Periodicite, { libelle: string; suffixe: string; mois: number }> = {
  MENSUEL: { libelle: 'Mensuel', suffixe: '/ mois', mois: 1 },
  SEMESTRIEL: { libelle: 'Semestriel', suffixe: '/ 6 mois', mois: 6 },
  ANNUEL: { libelle: 'Annuel', suffixe: '/ an', mois: 12 },
};
