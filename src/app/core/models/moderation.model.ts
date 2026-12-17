export interface PersonneForum {
  id: number;
  nom?: string;
  prenom?: string;
  email?: string;
}

export interface MessageSignale {
  id: number;
  contenu: string;
  date_envoi: string | null;
  est_masque: boolean;
  auteur: PersonneForum | null;
  sujet: { id: number; titre: string } | null;
}

export interface Signalement {
  id: number;
  motif: string | null;
  date_signalement: string | null;
  traite: boolean;
  utilisateur?: PersonneForum;
  message?: MessageSignale;
  created_at?: string;
}

/** Message masqué (lecture tolérante de MessageForumResource). */
export interface MessageMasque {
  id: number;
  contenu: string;
  date_envoi?: string | null;
  date_masquage?: string | null;
  auteur?: PersonneForum | null;
  sujet?: { id: number; titre: string } | null;
  masque_par?: any;
  [champ: string]: unknown;
}

export interface Page<T> {
  data: T[];
  current_page: number;
  last_page: number;
  total: number;
}

export function nomPersonne(p: PersonneForum | null | undefined): string {
  const u = (p as any)?.utilisateur ?? p;
  return [u?.prenom, u?.nom].filter(Boolean).join(' ') || 'Utilisateur inconnu';
}

export interface PersonneRole extends PersonneForum {
  role?: string | null;
}

export interface SujetAdmin {
  id: number;
  titre: string;
  contenu: string;
  est_resolu: boolean;
  date_creation: string | null;
  auteur: PersonneRole | null;
  technologie: { id: number; nom: string } | null;
  nb_messages: number;
  nb_masques: number;
  nb_signales: number;
}


export interface MessageAdmin {
  id: number;
  contenu: string;
  date_envoi: string | null;

  // Votes
  nb_votes: number;
  a_vote: boolean;
  est_mon_message: boolean;

  // Modération
  nb_signalements: number;
  signalements_en_attente: number;
  est_masque: boolean;
  date_masquage: string | null;
  masque_par: string | null;

  // Auteur
  auteur: PersonneRole | null;
}


export const ROLES_FORUM: Record<string, { libelle: string; couleur: string; fond: string }> = {
  ADMIN: { libelle: 'Admin', couleur: '#FFFFFF', fond: '#2B1A5E' },
  ENCADREUR: { libelle: 'Encadreur', couleur: '#C2410C', fond: '#FFF1E3' },
  APPRENANT: { libelle: 'Apprenant', couleur: '#6A2FC0', fond: '#EDE4FB' },
};
