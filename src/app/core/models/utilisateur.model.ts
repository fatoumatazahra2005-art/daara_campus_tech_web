export type Role = 'ADMIN' | 'ENCADREUR' | 'APPRENANT';
export type StatutCompte = 'ACTIF' | 'BLOQUE' | 'DESACTIVE';

export interface CodeList<V extends string = string> {
  id: number;
  type: string;
  value: V;
  description?: string | null;
}

export interface Utilisateur {
  id: number;
  nom: string;
  prenom: string;
  email: string;
  telephone: string | null;
  role: CodeList<Role>;
  statut_compte: CodeList<StatutCompte>;
}

export interface UtilisateurApi {
  id: number;
  nom: string;
  prenom: string;
  email: string;
  telephone: string | null;
  role: CodeList<Role> | null;
  statut_compte: CodeList<StatutCompte> | null;
  encadreur?: Encadreur | null;
}

export interface ReponsePaginee<T> {
  current_page: number;
  data: T[];
  last_page: number;
  per_page: number;
  total: number;
}

export interface CreerUtilisateurRequest {
  role: Extract<Role, 'ADMIN' | 'ENCADREUR'>;
  nom: string;
  prenom: string;
  email: string;
  telephone: string;
  password: string;
  specialite?: string | null;
}

export interface ModifierUtilisateurRequest {
  nom: string;
  prenom: string;
  email: string;
  telephone: string;
  specialite?: string | null;
}

export interface Encadreur {
  id: number;
  specialite: string | null;
}
