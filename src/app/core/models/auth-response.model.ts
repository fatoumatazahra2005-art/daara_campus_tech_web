
import { Utilisateur } from './utilisateur.model';

export interface AuthResponse {
  message: string;
  token: string;
  utilisateur: Utilisateur;
}
