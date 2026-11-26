import { apiGet } from './client';
import type {
  Brand,
  Category,
  HealthResponse,
  MetaResponse,
  MetricsResponse,
} from '@/types/api';

/** GET /health */
export function getHealth(): Promise<HealthResponse> {
  return apiGet<HealthResponse>('/health');
}

/** GET /meta */
export function getMeta(): Promise<MetaResponse> {
  return apiGet<MetaResponse>('/meta');
}

/** GET /categories */
export function getCategories(): Promise<Category[]> {
  return apiGet<Category[]>('/categories');
}

/** GET /brands */
export function getBrands(): Promise<Brand[]> {
  return apiGet<Brand[]>('/brands');
}

/** GET /metrics */
export function getMetrics(): Promise<MetricsResponse> {
  return apiGet<MetricsResponse>('/metrics');
}
