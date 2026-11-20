import { CodeList } from './utilisateur.model';
import { StatutCours } from './cours.model';
import { Bloc } from './bloc.model';
import { ProjetGuide } from './projet-guide.model';

export type NiveauCours = 'DEBUTANT' | 'INTERMEDIAIRE' | 'AVANCE';
export type LangueCours = 'FR' | 'EN';
export type ModeQuiz = 'ENTRAINEMENT' | 'EVALUATION';
export type TypeQuestion = 'VRAI_FAUX' | 'CHOIX_UNIQUE' | 'CHOIX_MULTIPLE';

export interface CoursDetail {
  id: number;
  titre: string;
  description: string;
  niveau: CodeList<NiveauCours>;
  langue: CodeList<LangueCours> | null;
  est_certifiant: boolean;
  image_couverture: string | null;
  statut: CodeList<StatutCours>;
  motif_refus: string | null;
  date_creation: string;
  date_publication: string | null;
  a_relire?: boolean;
  modifie_le?: string | null;
  technologie: {
    id: number;
    nom: string;
  } | null;
  auteur: {
    id: number;
    nom: string;
  };
  modules: ModuleDetail[];
  projets_guides: ProjetGuide[];
}

export interface ModuleDetail {
  id: number;
  titre: string;
  description: string;
  ordre: number;
  actif: boolean;
  chapitres: ChapitreDetail[];
}

export interface ChapitreDetail {
  id: number;
  titre: string;
  objectif: string | null;
  prerequis: string | null;
  ordre: number;
  duree_estimee: number;
  xp_recompense: number;
  actif: boolean;
  blocs: Bloc[];
  quiz: QuizDetail | null;
}

export interface QuizDetail {
  id: number;
  titre: string;
  duree_limite: number | null;
  mode: CodeList<ModeQuiz> | null;
  seuil_reussite: number;
  xp_bonus: number;
  actif: boolean;
  questions: QuestionDetail[];
}

export interface QuestionDetail {
  id: number;
  enonce: string;
  explication: string | null;
  type: CodeList<TypeQuestion> | null;
  points: number;
  ordre: number;
  actif: boolean;
  propositions: PropositionDetail[];
}

export interface PropositionDetail {
  id: number;
  texte: string;
  est_correcte: boolean;
  ordre: number;
  actif: boolean;
}
