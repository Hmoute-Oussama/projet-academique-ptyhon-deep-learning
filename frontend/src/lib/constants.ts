/** Constantes transverses de l'application. */

/** Base URL de l'API, résolue depuis la variable d'environnement Vite. */
export const API_BASE_URL: string = import.meta.env.VITE_API_BASE_URL ?? '/api/v1';

/** Nom affiché de l'application. */
export const APP_NAME: string = import.meta.env.VITE_APP_NAME ?? 'VisionCart';

/** Limites d'upload appliquées côté client (synchronisées avec GET /meta). */
export const UPLOAD_MAX_BYTES_FALLBACK = 5 * 1024 * 1024; // 5 Mio
export const UPLOAD_MIN_DIMENSION_FALLBACK = 64;

/** Types MIME acceptés par défaut si GET /meta n'a pas encore répondu. */
export const ALLOWED_MIMES_FALLBACK = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/bmp',
] as const;

/** Bornes de l'interface de recherche. */
export const TOP_K_MIN = 1;
export const TOP_K_MAX = 60;
export const DEFAULT_TOP_K = 24;
export const MIN_SCORE_MIN = 0;
export const MIN_SCORE_MAX = 1;

/** Taille de page par défaut du catalogue. */
export const CATALOG_PER_PAGE = 24;
export const CATALOG_PER_PAGE_OPTIONS = [12, 24, 36, 48, 60] as const;

/** Clés de stockage local / session. */
export const STORAGE_KEYS = {
  theme: 'visioncart.theme',
  accessToken: 'visioncart.auth.accessToken',
  refreshToken: 'visioncart.auth.refreshToken',
  queryImage: 'visioncart.queryImage',
  cart: 'visioncart.cart',
} as const;

/** Libellés de tri du catalogue (enum de l'API → texte FR). */
export const SORT_LABELS: Record<string, string> = {
  relevance: 'Pertinence',
  price_asc: 'Prix croissant',
  price_desc: 'Prix décroissant',
  newest: 'Nouveautés',
  rating: 'Mieux notés',
};
