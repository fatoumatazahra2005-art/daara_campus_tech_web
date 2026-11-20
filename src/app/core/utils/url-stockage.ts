import { environment } from '../../../../environments/environment';

/**
 * Transforme un chemin du disque « public » de Laravel (ex. « cours/abc.jpg »)
 * en URL complète (ex. « http://127.0.0.1:8000/storage/cours/abc.jpg »).
 * Une URL déjà complète (http…, data:…) est renvoyée telle quelle.
 */
export function urlStockage(chemin: string | null | undefined): string | null {
  if (!chemin) return null;
  if (/^(https?:|data:|blob:)/.test(chemin)) return chemin;

  // http://127.0.0.1:8000/api/v1 → http://127.0.0.1:8000
  const base = environment.apiUrl.replace(/\/api(\/v\d+)?\/?$/, '');
  return `${base}/storage/${chemin.replace(/^\/?(storage\/)?/, '')}`;
}
