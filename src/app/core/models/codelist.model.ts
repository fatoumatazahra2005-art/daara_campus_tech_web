/** Une valeur du référentiel CodeList (GET /codelists). */
export interface CodeListValeur {
  id: number;
  type: string;
  value: string;
  description: string | null;
  ordre: number;
  active: boolean;
  est_systeme: boolean;
  date_creation: string | null;
  /** Nombre de lignes qui utilisent cette valeur, toutes tables confondues. */
  utilisations: number;
  /** Faux si la valeur est système ou déjà utilisée (il faut alors la désactiver). */
  supprimable: boolean;
}

/** Un type de liste et son nombre de valeurs (GET /codelists/types). */
export interface TypeCodeList {
  type: string;
  total: number;
  actives: number;
}

export interface NouvelleValeur {
  type: string;
  value: string;
  description?: string | null;
  ordre?: number | null;
}

export interface ModificationValeur {
  description?: string | null;
  ordre?: number | null;
}
