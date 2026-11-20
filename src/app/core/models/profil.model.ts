/** Profil de l'administrateur ou de l'encadreur (GET /profil). */
export interface Profil {
  id: number;
  prenom: string;
  nom: string;
  email: string;
  telephone: string | null;
  role: 'ADMIN' | 'ENCADREUR' | 'APPRENANT' | null;
  membre_depuis: string | null;
  /** Encadreur uniquement. */
  specialite?: string | null;
}

export interface ModificationProfil {
  prenom?: string;
  nom?: string;
  email?: string;
  telephone?: string | null;
  specialite?: string | null;
  /** Obligatoire seulement si l'email change. */
  mot_de_passe_actuel?: string | null;
}

export interface ChangementMotDePasse {
  mot_de_passe_actuel: string;
  nouveau_mot_de_passe: string;
  nouveau_mot_de_passe_confirmation: string;
}
