import { Proposition } from './proposition.model';

export interface Question {
  id: number;
  quiz_id: number;
  enonce: string;
  type: string;
  points: number;
  ordre: number;
  explication?: string;
  propositions?: Proposition[];
  created_at?: string;
  updated_at?: string;
}

export interface QuestionRequest {
  enonce: string;
  type: string;
  points: number;
  explication: string;
  ordre?: number;
}
