import { apiDelete, apiGet, apiPost, apiPut, buildQueryString } from './client';
import type {
  AdminProductPayload,
  AdminProductsQuery,
  AdminStats,
  PagedProducts,
  Product,
  ProductReindexResponse,
  ReindexRequest,
  ReindexResponse,
} from '@/types/api';

/* ------------------------------- Produits ------------------------------- */

/** GET /admin/products — inclut les produits inactifs. */
export function getAdminProducts(query: AdminProductsQuery = {}): Promise<PagedProducts> {
  const qs = buildQueryString({
    page: query.page,
    per_page: query.per_page,
    q: query.q,
    is_active: query.is_active,
  });
  return apiGet<PagedProducts>(`/admin/products${qs}`);
}

function buildProductFormData(payload: AdminProductPayload, image?: Blob): FormData {
  const form = new FormData();
  form.append('payload', JSON.stringify(payload));
  if (image) {
    form.append('image', image, 'product.jpg');
  }
  return form;
}

/** GET /admin/products/{id} — produit admin, y compris inactif. */
export function getAdminProduct(id: number): Promise<Product> {
  return apiGet<Product>(`/admin/products/${id}`);
}

/** POST /admin/products — création (multipart : `payload` JSON + `image`). */
export function createAdminProduct(
  payload: AdminProductPayload,
  image: Blob,
): Promise<Product> {
  return apiPost<Product>('/admin/products', buildProductFormData(payload, image));
}

/** PUT /admin/products/{id} — mise à jour (JSON ou multipart si nouvelle image). */
export function updateAdminProduct(
  id: number,
  payload: AdminProductPayload,
  image?: Blob,
): Promise<Product> {
  if (image) {
    return apiPut<Product>(`/admin/products/${id}`, buildProductFormData(payload, image));
  }
  return apiPut<Product>(`/admin/products/${id}`, payload, {
    headers: { 'Content-Type': 'application/json' },
  });
}

/** DELETE /admin/products/{id} */
export function deleteAdminProduct(id: number): Promise<void> {
  return apiDelete<void>(`/admin/products/${id}`);
}

/* ----------------------------- Ré-indexation ---------------------------- */

/** POST /admin/products/{id}/reindex */
export function reindexProduct(id: number): Promise<ProductReindexResponse> {
  return apiPost<ProductReindexResponse>(`/admin/products/${id}/reindex`);
}

/** POST /admin/reindex — ré-indexation globale. */
export function reindexAll(body: ReindexRequest): Promise<ReindexResponse> {
  return apiPost<ReindexResponse>('/admin/reindex', body);
}

/* --------------------------- Statistiques ------------------------------- */

/** GET /admin/stats */
export function getAdminStats(): Promise<AdminStats> {
  return apiGet<AdminStats>('/admin/stats');
}
