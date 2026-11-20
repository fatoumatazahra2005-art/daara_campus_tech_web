export type RoleUtilisateur = 'ADMIN' | 'ENCADREUR' | 'APPRENANT';
export type StatutCompte = 'ACTIF' | 'BLOQUE' | 'DESACTIVE';
export type NiveauApprenant = 'DEBUTANT' | 'INTERMEDIAIRE' | 'AVANCE';
export type ActionStatut = 'bloquer' | 'activer' | 'desactiver';

export interface ValeurCode {
  id: number;
  type?: string;
  value: string;
}

export interface ProfilApprenant {
  id: number;
  xp_total: number | null;
  niveau_xp: number | null;
  serie_jours_consecutifs: number | null;
  date_derniere_activite: string | null;
  essai_utilise: boolean;
  niveau?: ValeurCode | null;
}

export interface ProfilEncadreur {
  id: number;
  specialite: string | null;
}

/** Utilisateur tel que renvoyé par /admin/utilisateurs (relations en snake_case). */
export interface UtilisateurAdmin {
  id: number;
  nom: string;
  prenom: string;
  email: string;
  telephone: string | null;
  role: ValeurCode | null;
  statut_compte: ValeurCode | null;
  apprenant?: ProfilApprenant | null;
  encadreur?: ProfilEncadreur | null;
  created_at?: string | null;
}

export interface PageUtilisateurs {
  data: UtilisateurAdmin[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

export interface FiltresUtilisateurs {
  page?: number;
  recherche?: string;
  role?: RoleUtilisateur | null;
  statut?: StatutCompte | null;
  par_page?: number;
}

export interface DonneesUtilisateur {
  role?: 'ADMIN' | 'ENCADREUR';
  nom: string;
  prenom: string;
  email: string;
  telephone: string | null;
  password?: string;
  password_confirmation?: string;
  specialite?: string | null;
}

interface Apparence {
  libelle: string;
  icone: string;
  couleur: string;
  fond: string;
}

export const ROLES: Record<RoleUtilisateur, Apparence> = {
  APPRENANT: { libelle: 'Apprenant', icone: 'school', couleur: '#6A2FC0', fond: '#EDE4FB' },
  ENCADREUR: { libelle: 'Encadreur', icone: 'co_present', couleur: '#C2410C', fond: '#FFF1E3' },
  ADMIN: { libelle: 'Administrateur', icone: 'admin_panel_settings', couleur: '#FFFFFF', fond: '#2B1A5E' },
};

export const STATUTS_COMPTE: Record<StatutCompte, Apparence> = {
  ACTIF: { libelle: 'Actif', icone: 'check_circle', couleur: '#157A52', fond: '#E6F7F0' },
  BLOQUE: { libelle: 'Bloqué', icone: 'block', couleur: '#B42328', fond: '#FDECEC' },
  DESACTIVE: { libelle: 'Désactivé', icone: 'do_not_disturb_on', couleur: '#5B4D86', fond: '#EFEDF4' },
};

export const NIVEAUX_APPRENANT: Record<NiveauApprenant, string> = {
  DEBUTANT: 'Débutant',
  INTERMEDIAIRE: 'Intermédiaire',
  AVANCE: 'Avancé',
};

// ============== Fonctions utilitaires ==============

export function roleDe(u: UtilisateurAdmin | null | undefined): RoleUtilisateur | null {
  return (u?.role?.value ?? null) as RoleUtilisateur | null;
}

export function statutDe(u: UtilisateurAdmin | null | undefined): StatutCompte | null {
  return (u?.statut_compte?.value ?? null) as StatutCompte | null;
}

export function nomComplet(u: UtilisateurAdmin | null | undefined): string {
  return [u?.prenom, u?.nom].filter(Boolean).join(' ') || '—';
}

export function initiales(u: UtilisateurAdmin | null | undefined): string {
  return ((u?.prenom?.[0] ?? '') + (u?.nom?.[0] ?? '')).toUpperCase() || '?';
}

/** Les apprenants gèrent leur profil depuis le mobile : seuls ADMIN et ENCADREUR sont modifiables ici. */
export function peutModifier(u: UtilisateurAdmin): boolean {
  const r = roleDe(u);
  return r === 'ADMIN' || r === 'ENCADREUR';
}

export function peutSupprimer(u: UtilisateurAdmin, moiId: number | null): boolean {
  return roleDe(u) !== 'ADMIN' && u.id !== moiId;
}

export interface ActionCompte {
  action: ActionStatut;
  libelle: string;
  icone: string;
  danger: boolean;
  explication: string;
}

/** Actions de statut possibles, selon les transitions du backend (RG32). */
export function actionsStatut(u: UtilisateurAdmin, moiId: number | null): ActionCompte[] {
  const role = roleDe(u);
  const statut = statutDe(u);
  const actions: ActionCompte[] = [];

  if (statut === 'BLOQUE') {
    actions.push({
      action: 'activer', libelle: 'Débloquer', icone: 'lock_open', danger: false,
      explication: "L'utilisateur pourra de nouveau se connecter.",
    });
  }

  if (statut === 'DESACTIVE') {
    actions.push({
      action: 'activer', libelle: 'Réactiver', icone: 'restart_alt', danger: false,
      explication: "Le compte redevient actif et l'utilisateur retrouve tout son historique.",
    });
  }

  if (role !== 'ADMIN' && u.id !== moiId) {
    if (statut === 'ACTIF') {
      actions.push({
        action: 'bloquer', libelle: 'Bloquer', icone: 'block', danger: true,
        explication: "L'utilisateur est déconnecté de tous ses appareils et ne peut plus se connecter jusqu'à son déblocage.",
      });
    }
    if (statut === 'ACTIF' || statut === 'BLOQUE') {
      actions.push({
        action: 'desactiver', libelle: 'Désactiver', icone: 'do_not_disturb_on', danger: true,
        explication: 'Le compte est fermé, mais son historique est conservé (RG32). Il pourra être réactivé.',
      });
    }
  }

  return actions;
}

/** Mot de passe aléatoire de 12 caractères (majuscule, minuscule, chiffre, symbole). */
export function genererMotDePasse(longueur = 12): string {
  const groupes = ['ABCDEFGHJKLMNPQRSTUVWXYZ', 'abcdefghijkmnpqrstuvwxyz', '23456789', '@#$%&*!?'];
  const tous = groupes.join('');
  const aleatoire = (n: number) => crypto.getRandomValues(new Uint32Array(1))[0] % n;

  const caracteres = groupes.map((g) => g[aleatoire(g.length)]);
  while (caracteres.length < longueur) caracteres.push(tous[aleatoire(tous.length)]);

  // Mélange de Fisher-Yates.
  for (let i = caracteres.length - 1; i > 0; i--) {
    const j = aleatoire(i + 1);
    [caracteres[i], caracteres[j]] = [caracteres[j], caracteres[i]];
  }
  return caracteres.join('');
}
