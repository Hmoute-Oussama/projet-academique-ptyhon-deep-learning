import { SlidersHorizontal, X } from 'lucide-react';
import { useState } from 'react';
import { Container } from '@/components/layout/Container';
import { SearchBar } from '@/components/search/SearchBar';
import { ProductCard } from '@/components/catalog/ProductCard';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { Pagination } from '@/components/ui/Pagination';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Badge } from '@/components/ui/Badge';
import { useCatalog } from '@/hooks/useCatalog';
import { pluralize } from '@/lib/formatters';
import { SORT_LABELS } from '@/lib/constants';
import type { ProductSort } from '@/types/api';

const SORT_OPTIONS = Object.entries(SORT_LABELS).map(([value, label]) => ({ value, label }));

export default function CatalogPage() {
  const { filters, query, update, reset, hasActiveFilters } = useCatalog();
  const [filtersOpen, setFiltersOpen] = useState(false);

  const { data, isLoading, isError, error } = query;

  const handleSearch = (q: string) => update({ q });
  const handleSort = (sort: string) => update({ sort: sort as ProductSort });
  const handlePage = (page: number) => update({ page }, { keepPage: true });

  if (isError) {
    return (
      <Container className="py-20">
        <ErrorState error={error} title="Erreur lors du chargement" />
      </Container>
    );
  }

  return (
    <div className="py-10">
      <Container>
        {/* Header */}
        <div className="mb-8">
          <h1 className="font-display text-display font-medium text-ink-900 dark:text-ink-50">
            Catalogue
          </h1>
          {data && (
            <p className="mt-1 text-sm text-ink-500 dark:text-ink-400">
              {pluralize(data.pagination.total, 'article')}
            </p>
          )}
        </div>

        {/* Controls */}
        <div className="mb-6 flex flex-wrap items-center gap-3 border-b border-ink-200/60 pb-5 dark:border-ink-800/60">
          <div className="flex-1 min-w-[240px]">
            <SearchBar
              onSearch={handleSearch}
              defaultValue={filters.q}
              placeholder="Rechercher dans le catalogue…"
            />
          </div>

          <Select
            value={filters.sort}
            onChange={(e) => handleSort(e.target.value)}
            aria-label="Trier par"
            className="w-40"
          >
            {SORT_OPTIONS.map(({ value, label }) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </Select>

          <Button
            variant="outline"
            size="md"
            leftIcon={<SlidersHorizontal className="h-4 w-4" />}
            onClick={() => setFiltersOpen((v) => !v)}
            aria-expanded={filtersOpen}
          >
            Filtres
            {hasActiveFilters && (
              <Badge variant="brand" className="ml-1.5 h-5 w-5 p-0 text-[11px]">!</Badge>
            )}
          </Button>

          {hasActiveFilters && (
            <button
              onClick={reset}
              className="inline-flex items-center gap-1 text-sm text-ink-400 transition-colors hover:text-ink-900 dark:hover:text-ink-50"
            >
              <X className="h-4 w-4" />
              Effacer
            </button>
          )}
        </div>

        {/* Filters */}
        {filtersOpen && data && (
          <div className="mb-6 space-y-5 rounded-xl border border-ink-200/60 bg-surface-muted p-5 dark:border-ink-800/60 dark:bg-ink-900/50">
            {data.facets.categories.length > 0 && (
              <fieldset>
                <legend className="mb-2.5 font-mono text-[11px] font-medium uppercase tracking-wider text-ink-400">
                  Catégories
                </legend>
                <div className="flex flex-wrap gap-2">
                  {data.facets.categories.map(({ slug, name, count }) => {
                    const active = filters.categories.includes(slug);
                    return (
                      <button
                        key={slug}
                        type="button"
                        onClick={() =>
                          update({
                            categories: active
                              ? filters.categories.filter((c) => c !== slug)
                              : [...filters.categories, slug],
                          })
                        }
                        className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                          active
                            ? 'bg-ink-900 text-ink-50 dark:bg-ink-50 dark:text-ink-950'
                            : 'border border-ink-200 text-ink-600 hover:border-ink-300 hover:bg-white dark:border-ink-700 dark:text-ink-300 dark:hover:bg-ink-800'
                        }`}
                      >
                        {name} <span className="opacity-60">{count}</span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            )}

            <div className="flex flex-wrap gap-8">
              <fieldset>
                <legend className="mb-2.5 font-mono text-[11px] font-medium uppercase tracking-wider text-ink-400">
                  Prix (€)
                </legend>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={0}
                    placeholder="Min"
                    value={filters.minPrice ?? ''}
                    onChange={(e) => update({ minPrice: e.target.value ? Number(e.target.value) : null })}
                    className="h-9 w-24 rounded-md border border-ink-200 px-2.5 text-sm dark:border-ink-700 dark:bg-ink-900"
                  />
                  <span className="text-ink-300">—</span>
                  <input
                    type="number"
                    min={0}
                    placeholder="Max"
                    value={filters.maxPrice ?? ''}
                    onChange={(e) => update({ maxPrice: e.target.value ? Number(e.target.value) : null })}
                    className="h-9 w-24 rounded-md border border-ink-200 px-2.5 text-sm dark:border-ink-700 dark:bg-ink-900"
                  />
                </div>
              </fieldset>

              <fieldset>
                <legend className="mb-2.5 font-mono text-[11px] font-medium uppercase tracking-wider text-ink-400">
                  Disponibilité
                </legend>
                <label className="flex cursor-pointer items-center gap-2 text-sm text-ink-600 dark:text-ink-300">
                  <input
                    type="checkbox"
                    checked={filters.inStock}
                    onChange={(e) => update({ inStock: e.target.checked })}
                    className="h-4 w-4 rounded border-ink-300 accent-clay-600 dark:border-ink-600"
                  />
                  En stock uniquement
                </label>
              </fieldset>
            </div>
          </div>
        )}

        {/* Grid */}
        {isLoading ? (
          <div className="grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: Math.min(filters.perPage, 12) }).map((_, i) => (
              <Skeleton key={i} className="aspect-[4/5] rounded-lg" />
            ))}
          </div>
        ) : !data || data.items.length === 0 ? (
          <EmptyState
            title="Aucun article trouvé"
            description={
              hasActiveFilters
                ? "Modifiez vos filtres pour trouver ce que vous cherchez."
                : "Le catalogue est vide."
            }
            action={
              hasActiveFilters ? (
                <Button variant="outline" size="sm" onClick={reset}>Effacer les filtres</Button>
              ) : undefined
            }
          />
        ) : (
          <>
            <div className="grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
              {data.items.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>

            {data.pagination.pages > 1 && (
              <div className="mt-12 flex justify-center">
                <Pagination
                  page={data.pagination.page}
                  pages={data.pagination.pages}
                  total={data.pagination.total}
                  onPageChange={handlePage}
                />
              </div>
            )}
          </>
        )}
      </Container>
    </div>
  );
}
