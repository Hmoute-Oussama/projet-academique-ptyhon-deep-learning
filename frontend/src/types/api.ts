/**
 * Types du contrat d'API VisionCart v1.
 * Source de vérité : docs/ARCHITECTURE.md — §5 « Contrat d'API — /api/v1 ».
 *
 * Ces types reproduisent *à la lettre* les champs renvoyés par le back-end
 * (snake_case côté JSON, conformément au contrat).
 */

/* ------------------------------------------------------------------ */
/* 5.1 — Types partagés                                                */
/* ------------------------------------------------------------------ */

export interface CategoryRef {
  id: number;
  slug: string;
  name: string;
}

export interface BrandRef {
  id: number;
  slug: string;
  name: string;
}

export interface Product {
  id: number;
  sku: string;
  slug: string;
  name: string;
  description: string;
  /** Prix en unité monétaire (ex. 1299.0). */
  price: number;
  /** Devise ISO 4217 (ex. "EUR"). */
  currency: string;
  stock: number;
  /** Note 0..5, ou null si non noté. */
  rating: number | null;
  category: CategoryRef | null;
  brand: BrandRef | null;
  /** URL absolue de l'image principale. */
  image_url: string;
  thumbnail_url: string;
  is_active?: boolean;
  /** ISO-8601 UTC. */
  created_at: string;
  updated_at: string;
}

export interface Pagination {
  page: number;
  per_page: number;
  total: number;
  pages: number;
  has_next: boolean;
  has_prev: boolean;
}

export interface FacetBucket {
  slug: string;
  name: string;
  count: number;
}

export interface Facets {
  categories: FacetBucket[];
  brands: FacetBucket[];
  price: { min: number; max: number };
}

export interface PagedProducts {
  items: Product[];
  pagination: Pagination;
  facets: Facets;
}

/* ------------------------------------------------------------------ */
/* 5.2 — Santé & méta                                                  */
/* ------------------------------------------------------------------ */

export type HealthStatus = 'ok' | 'degraded';

export interface HealthResponse {
  status: HealthStatus;
  version: string;
  environment: string;
  uptime_s: number;
  checks: Record<string, string>;
}

export interface EngineInfo {
  extractor: string;
  embedding_dim: number;
  metric: string;
  index_backend: string;
  index_ready: boolean;
}

export interface MetaLimits {
  max_upload_bytes: number;
  allowed_mimes: string[];
  min_dimension: number;
  max_top_k: number;
}

export interface MetaCatalog {
  products: number;
  categories: number;
  brands: number;
  images: number;
}

export interface MetaResponse {
  app_name: string;
  version: string;
  engine: EngineInfo;
  limits: MetaLimits;
  catalog: MetaCatalog;
}

/* ------------------------------------------------------------------ */
/* 5.3 — Catalogue                                                     */
/* ------------------------------------------------------------------ */

export interface Category extends CategoryRef {
  description: string | null;
  product_count: number;
}

export interface Brand extends BrandRef {
  product_count: number;
}

export type ProductSort = 'relevance' | 'price_asc' | 'price_desc' | 'newest' | 'rating';

export interface ProductsQuery {
  page?: number;
  per_page?: number;
  q?: string;
  category?: string[];
  brand?: string[];
  min_price?: number;
  max_price?: number;
  in_stock?: boolean;
  sort?: ProductSort;
  seed?: number;
}

export interface SuggestionsResponse {
  items: Product[];
  generated_at: string;
}

export interface ProductDetail extends Product {
  gallery: string[];
  related: Product[];
}

/* ------------------------------------------------------------------ */
/* 5.4 — Recherche                                                     */
/* ------------------------------------------------------------------ */

export interface SearchConfig {
  extractor: string;
  embedding_dim: number;
  metric: string;
  index_backend: string;
  index_ready: boolean;
  indexed_products: number;
  default_top_k: number;
  max_top_k: number;
  min_score: number;
  hybrid_enabled: boolean;
  blend_alpha: number;
}

export interface SearchQueryImage {
  filename: string;
  mime: string;
  width: number;
  height: number;
  sha256: string;
}

export interface SearchQueryInfo {
  text: string | null;
  top_k: number;
  category: string | null;
  min_score: number;
  has_image: boolean;
  image: SearchQueryImage | null;
}

export type MatchedOn = 'visual' | 'text' | 'hybrid';

export interface SearchResultItem {
  rank: number;
  score: number;
  visual_score: number;
  text_score: number;
  similarity_percent: number;
  matched_on: string;
  product: Product;
}

export interface SearchResponse {
  query: SearchQueryInfo;
  engine: EngineInfo;
  took_ms: number;
  candidates: number;
  returned: number;
  results: SearchResultItem[];
  message: string | null;
}

export interface TextSearchRequest {
  q: string;
  page?: number;
  per_page?: number;
  category?: string;
}

export interface TextSearchResponse extends PagedProducts {
  query: { q: string };
}

export interface SearchLogEntry {
  id: number;
  kind: string;
  query_text: string | null;
  top_k: number;
  took_ms: number;
  result_count: number;
  created_at: string;
}

export interface SearchHistoryResponse {
  items: SearchLogEntry[];
}

/* ------------------------------------------------------------------ */
/* 5.5 — Administration (JWT requis)                                   */
/* ------------------------------------------------------------------ */

export interface AdminUser {
  id: number;
  email: string;
  full_name: string;
}

export interface LoginResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
  user: AdminUser;
}

export interface RefreshResponse {
  access_token: string;
  expires_in: number;
}

export interface AdminMe extends AdminUser {
  last_login_at: string | null;
}

export interface AdminProductPayload {
  sku: string;
  name: string;
  description: string;
  price: number;
  currency: string;
  stock: number;
  rating: number | null;
  category_slug: string;
  brand_slug: string | null;
  is_active: boolean;
}

export interface AdminProductsQuery {
  page?: number;
  per_page?: number;
  q?: string;
  is_active?: boolean;
}

export interface AdminIndexInfo {
  backend: string;
  dimension: number;
  vectors: number;
  ready: boolean;
}

export interface AdminStats {
  products: number;
  active_products: number;
  categories: number;
  brands: number;
  images: number;
  embeddings: number;
  missing_embeddings: number;
  index: AdminIndexInfo;
  disk: { media_bytes: number };
}

export type ReindexScope = 'all' | 'missing' | 'stale';

export interface ReindexRequest {
  scope: ReindexScope;
  force?: boolean;
}

export interface ReindexResponse {
  processed: number;
  skipped: number;
  failed: number;
  took_ms: number;
  index_backend: string;
}

export interface ProductReindexResponse {
  product_id: number;
  reindexed: number;
  took_ms: number;
}

/* ------------------------------------------------------------------ */
/* 4.2 — Erreur normalisée                                             */
/* ------------------------------------------------------------------ */

export interface ApiErrorDetail {
  field?: string;
  issue?: string;
  value?: unknown;
  [key: string]: unknown;
}

export interface ApiErrorPayload {
  code: string;
  message: string;
  details?: ApiErrorDetail[] | null;
}

export interface ApiErrorBody {
  error: ApiErrorPayload;
  request_id?: string;
}

/* ------------------------------------------------------------------ */
/* 5.6 — Métriques                                                     */
/* ------------------------------------------------------------------ */

export interface MetricsResponse {
  uptime_s: number;
  requests: {
    total: number;
    by_status: Record<string, number>;
    avg_latency_ms: number;
  };
  searches: {
    image: number;
    text: number;
    hybrid: number;
    avg_took_ms: number;
  };
}
