import { apiGet, buildQueryString } from './client';
import type {
  PagedProducts,
  ProductDetail,
  ProductsQuery,
  SuggestionsResponse,
} from '@/types/api';

/** GET /products — exploration paginée du catalogue. */
export function getProducts(query: ProductsQuery = {}): Promise<PagedProducts> {
  const qs = buildQueryString({
    page: query.page,
    per_page: query.per_page,
    q: query.q,
    category: query.category,
    brand: query.brand,
    min_price: query.min_price,
    max_price: query.max_price,
    in_stock: query.in_stock,
    sort: query.sort,
    seed: query.seed,
  });
  return apiGet<PagedProducts>(`/products${qs}`);
}

/** GET /products/suggestions — produits tirés aléatoirement. */
export function getSuggestions(limit = 12, excludeCategory?: string): Promise<SuggestionsResponse> {
  const qs = buildQueryString({ limit, exclude_category: excludeCategory });
  return apiGet<SuggestionsResponse>(`/products/suggestions${qs}`);
}

/** GET /products/{slug} — fiche produit complète + galerie + produits liés. */
export function getProduct(slug: string): Promise<ProductDetail> {
  return apiGet<ProductDetail>(`/products/${encodeURIComponent(slug)}`);
}
