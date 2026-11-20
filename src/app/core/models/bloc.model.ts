export interface Bloc {
  id: number;
  type_bloc: 'TEXTE' | 'IMAGE' | 'CODE';
  ordre: number;

  contenu?: string;
  url_image?: string;
  alt?: string | null;
  code?: string;
  langage?: string;
}

export interface BlocRequest {
  type_bloc: 'TEXTE' | 'IMAGE' | 'CODE';
  contenu?: string;
  url_image?: string;
  alt?: string;
  code?: string;
  langage?: string;
}
