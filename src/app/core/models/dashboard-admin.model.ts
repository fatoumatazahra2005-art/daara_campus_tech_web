export interface StatistiquesAdmin {
  utilisateurs: {
    total: number;
    apprenants: number;
    encadreurs: number;
    administrateurs: number;
    actifs: number;
    bloques: number;
    desactives: number;
  };
  cours: {
    total: number;
    brouillons: number;
    en_attente: number;
    publies: number;
    refuses: number;
    archives: number;
  };
  parcours: {
    total: number;
    publies: number;
    brouillons: number;
    archives: number;
  };
  abonnements: {
    total: number;
    actifs: number;
    en_attente: number;
    expires: number;
    suspendus: number;
  };
  paiements: {
    total: number;
    valides: number;
    en_attente: number;
    echoues: number;
    montant_total_valide: number | string;
  };
}
