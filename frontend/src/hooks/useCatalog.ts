import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { keepPreviousData, useQuery, type UseQueryResult } from '@tanstack/react-query';
import { getProducts } from '@/api/products';
import { CATALOG_PER_PAGE, CATALOG_PER_PAGE_OPTIONS } from '@/lib/constants';
import type { PagedProducts, ProductSort } from '@/types/api';

export interface CatalogFilters {
  q: string;
  categories: string[];
  brands: string[];
  minPrice: number | null;
  maxPrice: number | null;
  inStock: boolean;
  sort: ProductSort;
  page: number;
  perPage: number;
}

const VALID_SORTS: ProductSort[] = ['relevance', 'price_asc', 'price_desc', 'newest', 'rating'];

function parseIntOr(value: string | null, fallback: number): number {
  if (!value || !/^\d+$/.test(value)) return fallback;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) ? parsed : fallback;
}

function parseFloatOrNull(value: string | null): number | null {
  if (value === null || value === '') return null;
  if (!/^-?(?:\d+\.?\d*|\.\d+)$/.test(value)) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

export function parseCatalogFilters(params: URLSearchParams): CatalogFilters {
  const sort = params.get('sort') as ProductSort | null;
  const perPage = parseIntOr(params.get('per_page'), CATALOG_PER_PAGE);
  return {
    q: params.get('q') ?? '',
    categories: [...new Set(params.getAll('category'))],
    brands: [...new Set(params.getAll('brand'))],
    minPrice: parseFloatOrNull(params.get('min_price')),
    maxPrice: parseFloatOrNull(params.get('max_price')),
    inStock: params.get('in_stock') === 'true',
    sort: sort && VALID_SORTS.includes(sort) ? sort : 'relevance',
    page: Math.max(1, parseIntOr(params.get('page'), 1)),
    perPage: (CATALOG_PER_PAGE_OPTIONS as readonly number[]).includes(perPage)
      ? perPage
      : CATALOG_PER_PAGE,
  };
}

export const catalogKeys = {
  all: ['catalog'] as const,
  list: (filters: CatalogFilters) => [...catalogKeys.all, filters] as const,
};

export interface UseCatalogResult {
  filters: CatalogFilters;
  query: UseQueryResult<PagedProducts>;
  /** Met à jour un ou plusieurs filtres (réinitialise la page sauf indication contraire). */
  update: (partial: Partial<CatalogFilters>, options?: { keepPage?: boolean }) => void;
  reset: () => void;
  /** Vrai si au moins un filtre est actif. */
  hasActiveFilters: boolean;
}

/**
 * Gère l'exploration du catalogue : les filtres proviennent (et sont écrits)
 * dans les query params de l'URL, ce qui rend chaque vue deep-linkable.
 */
export function useCatalog(): UseCatalogResult {
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = useMemo(() => parseCatalogFilters(searchParams), [searchParams]);

  const update = useCallback(
    (partial: Partial<CatalogFilters>, options?: { keepPage?: boolean }) => {
      const next: CatalogFilters = {
        ...filters,
        ...partial,
        page: options?.keepPage ? (partial.page ?? filters.page) : (partial.page ?? 1),
      };
      const params = new URLSearchParams();
      if (next.q) params.set('q', next.q);
      next.categories.forEach((slug) => params.append('category', slug));
      next.brands.forEach((slug) => params.append('brand', slug));
      if (next.minPrice !== null) params.set('min_price', String(next.minPrice));
      if (next.maxPrice !== null) params.set('max_price', String(next.maxPrice));
      if (next.inStock) params.set('in_stock', 'true');
      if (next.sort !== 'relevance') params.set('sort', next.sort);
      if (next.page > 1) params.set('page', String(next.page));
      if (next.perPage !== CATALOG_PER_PAGE) params.set('per_page', String(next.perPage));

      setSearchParams(params, { replace: true });
    },
    [filters, setSearchParams],
  );

  const reset = useCallback(() => setSearchParams(new URLSearchParams(), { replace: true }), [setSearchParams]);

  const query = useQuery({
    queryKey: catalogKeys.list(filters),
    queryFn: () =>
      getProducts({
        page: filters.page,
        per_page: filters.perPage,
        q: filters.q || undefined,
        category: filters.categories.length ? filters.categories : undefined,
        brand: filters.brands.length ? filters.brands : undefined,
        min_price: filters.minPrice ?? undefined,
        max_price: filters.maxPrice ?? undefined,
        in_stock: filters.inStock ? true : undefined,
        sort: filters.sort,
      }),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });

  const hasActiveFilters =
    filters.q !== '' ||
    filters.categories.length > 0 ||
    filters.brands.length > 0 ||
    filters.minPrice !== null ||
    filters.maxPrice !== null ||
    filters.inStock ||
    filters.sort !== 'relevance';

  return { filters, query, update, reset, hasActiveFilters };
}
