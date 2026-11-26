import { apiGet, apiPost } from './client';
import type {
  SearchConfig,
  SearchHistoryResponse,
  SearchResponse,
  TextSearchRequest,
  TextSearchResponse,
} from '@/types/api';

/** Champs du formulaire multipart de `POST /search/image`. */
export interface ImageSearchParams {
  image: Blob;
  /** Nom du fichier transmis au serveur. */
  filename?: string;
  q?: string;
  top_k?: number;
  category?: string;
  min_score?: number;
  use_camera?: boolean;
}

/** GET /search/config */
export function getSearchConfig(): Promise<SearchConfig> {
  return apiGet<SearchConfig>('/search/config');
}

/**
 * POST /search/image — recherche CBIR principale (multipart/form-data).
 * Seuls les champs définis (non vides) sont envoyés.
 */
export function searchByImage(params: ImageSearchParams): Promise<SearchResponse> {
  const form = new FormData();
  form.append('image', params.image, params.filename ?? 'query.jpg');
  if (params.q) form.append('q', params.q);
  if (params.top_k !== undefined) form.append('top_k', String(params.top_k));
  if (params.category) form.append('category', params.category);
  if (params.min_score !== undefined) form.append('min_score', String(params.min_score));
  if (params.use_camera) form.append('use_camera', 'true');

  // On ne fixe PAS le Content-Type : le navigateur ajoute le boundary.
  return apiPost<SearchResponse>('/search/image', form);
}

/** POST /search/text — recherche textuelle classique. */
export function searchByText(body: TextSearchRequest): Promise<TextSearchResponse> {
  return apiPost<TextSearchResponse>('/search/text', body);
}

/** GET /search/history */
export function getSearchHistory(limit = 20): Promise<SearchHistoryResponse> {
  return apiGet<SearchHistoryResponse>(`/search/history?limit=${limit}`);
}
