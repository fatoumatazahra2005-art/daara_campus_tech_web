
export type StatutAbonnement =
  | 'EN_ATTENTE_PAIEMENT'
  | 'ESSAI'
  | 'ACTIF'
  | 'SUSPENDU'
  | 'RESILIE'
  | 'EXPIRE';

export interface PaiementAbonnement {
  id: number;
  montant: number;
  date_echeance: string | null;
  date_paiement: string | null;
  numero_echeance: number;
  reference: string | null;
  statut: string | null;
  methode: string | null;
}

export interface FormuleAbonnement {
  id: number;
  libelle: string;
  description?: string | null;
  prix: number;
  duree_mois?: number;
  nb_echeances_max?: number | null;
  quota_hors_ligne?: number | null;
  jours_essai?: number | null;
  limite_chapitres_essai?: number | null;
  active?: boolean;
  periodicite?: {
    id: number;
    value: string;
  } | null;
}

export interface PeriodeAbonnement {
  id: number;
  numero: number;
  date_debut: string;
  date_fin: string;
  prix_paye: number;
  nb_echeances: number;
  est_essai: boolean;
  formule?: FormuleAbonnement | null;
  paiements?: PaiementAbonnement[];
}

export interface Abonnement {
  id: number;

  statut:
    | {
    id: number;
    value: StatutAbonnement;
    description?: string | null;
  }
    | StatutAbonnement
    | null;

  credits_hors_ligne: number | null;
  date_resiliation: string | null;

  apprenant?: {
    id: number;
    utilisateur?: {
      id: number;
      nom: string;
      prenom: string;
      email: string;
      telephone: string | null;
    };
  };

  // Formule choisie pour la prochaine période payante.
  formule?: FormuleAbonnement | null;
  formule_prochaine_periode?: FormuleAbonnement | null;

  // Période actuellement en cours.
  periode_en_cours?: PeriodeAbonnement | null;

  // Historique des périodes avec leurs formules respectives.
  periodes?: PeriodeAbonnement[];

  created_at: string;
  updated_at?: string;
}

export interface PageAbonnements {
  data: Abonnement[];
  current_page: number;
  last_page: number;
  total: number;
}

interface Apparence {
  libelle: string;
  icone: string;
  couleur: string;
  fond: string;
}

export const STATUTS_ABONNEMENT: Record<StatutAbonnement, Apparence> = {
  ACTIF: {
    libelle: 'Actif',
    icone: 'check_circle',
    couleur: '#157A52',
    fond: '#E6F7F0',
  },
  ESSAI: {
    libelle: 'Essai',
    icone: 'redeem',
    couleur: '#2B5FC4',
    fond: '#E8F0FE',
  },
  EN_ATTENTE_PAIEMENT: {
    libelle: 'En attente de paiement',
    icone: 'hourglass_top',
    couleur: '#9A6400',
    fond: '#FFF6E0',
  },
  SUSPENDU: {
    libelle: 'Suspendu',
    icone: 'pause_circle',
    couleur: '#B42328',
    fond: '#FDECEC',
  },
  RESILIE: {
    libelle: 'Résilié',
    icone: 'cancel',
    couleur: '#5B4D86',
    fond: '#EFEDF4',
  },
  EXPIRE: {
    libelle: 'Expiré',
    icone: 'event_busy',
    couleur: '#5B4D86',
    fond: '#EFEDF4',
  },
};

export const STATUTS_PAIEMENT: Record<string, Apparence> = {
  VALIDE: {
    libelle: 'Validé',
    icone: 'check_circle',
    couleur: '#157A52',
    fond: '#E6F7F0',
  },
  EN_ATTENTE: {
    libelle: 'En attente',
    icone: 'hourglass_top',
    couleur: '#9A6400',
    fond: '#FFF6E0',
  },
  ECHOUE: {
    libelle: 'Échoué',
    icone: 'error',
    couleur: '#B42328',
    fond: '#FDECEC',
  },
};

export const METHODES_PAIEMENT: Record<string, string> = {
  WAVE: 'Wave',
  ORANGE_MONEY: 'Orange Money',
  FREE_MONEY: 'Free Money',
  CARTE: 'Carte bancaire',
};

export const PERIODICITES_LIBELLES: Record<string, string> = {
  MENSUEL: 'Mensuel',
  SEMESTRIEL: 'Semestriel',
  ANNUEL: 'Annuel',
};

/**
 * Le statut arrive en objet { value } ou en texte.
 */
export function statutAbonnement(
  a: Abonnement | null | undefined
): StatutAbonnement | null {
  const brut = a?.statut as unknown;

  const v =
    typeof brut === 'string'
      ? brut
      : (brut as { value?: string } | null)?.value;

  return (
    v && v in STATUTS_ABONNEMENT ? v : null
  ) as StatutAbonnement | null;
}

export function nomApprenant(a: Abonnement): string {
  const u = a.apprenant?.utilisateur;

  return [u?.prenom, u?.nom].filter(Boolean).join(' ') || '—';
}

/**
 * Référence générée par le simulateur de paiement.
 */
export function estSimule(p: PaiementAbonnement): boolean {
  return (p.reference ?? '').toUpperCase().startsWith('SIM-');
}
