
export interface Proposition {
  id: number;
  question_id: number;
  texte: string;
  est_correcte: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface PropositionRequest {
  texte: string;
  est_correcte: boolean;
}
