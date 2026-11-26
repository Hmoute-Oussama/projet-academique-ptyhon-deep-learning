import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { getBrands, getCategories, getHealth, getMeta } from '@/api/meta';
import type { Brand, Category, HealthResponse, MetaResponse } from '@/types/api';

export const metaKeys = {
  all: ['meta'] as const,
  config: () => [...metaKeys.all, 'config'] as const,
  health: () => [...metaKeys.all, 'health'] as const,
  categories: () => [...metaKeys.all, 'categories'] as const,
  brands: () => [...metaKeys.all, 'brands'] as const,
};

/** GET /meta — configuration publique du moteur (cache long). */
export function useMeta(): UseQueryResult<MetaResponse> {
  return useQuery({
    queryKey: metaKeys.config(),
    queryFn: getMeta,
    staleTime: 5 * 60_000,
  });
}

/** GET /health */
export function useHealth(): UseQueryResult<HealthResponse> {
  return useQuery({
    queryKey: metaKeys.health(),
    queryFn: getHealth,
    staleTime: 30_000,
    retry: false,
  });
}

/** GET /categories */
export function useCategories(): UseQueryResult<Category[]> {
  return useQuery({
    queryKey: metaKeys.categories(),
    queryFn: getCategories,
    staleTime: 5 * 60_000,
  });
}

/** GET /brands */
export function useBrands(): UseQueryResult<Brand[]> {
  return useQuery({
    queryKey: metaKeys.brands(),
    queryFn: getBrands,
    staleTime: 5 * 60_000,
  });
}
