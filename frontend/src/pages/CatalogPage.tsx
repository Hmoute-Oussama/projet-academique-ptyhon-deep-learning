import { ChevronRight, SlidersHorizontal, X } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Container } from '@/components/layout/Container';
import { ProductCard } from '@/components/catalog/ProductCard';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { Pagination } from '@/components/ui/Pagination';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { useCatalog, type CatalogFilters } from '@/hooks/useCatalog';
import { formatNumber, pluralize } from '@/lib/formatters';
import { SORT_LABELS } from '@/lib/constants';
import type { Facets, ProductSort } from '@/types/api';

const SORT_OPTIONS = Object.entries(SORT_LABELS).map(([value, label]) => ({ value, label }));

const GRID = 'grid grid-cols-2 gap-5 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4';

interface FacetPanelProps {
  facets: Facets;
  filters: CatalogFilters;
  update: (partial: Partial<CatalogFilters>) => void;
  reset: () => void;
}

function FacetPanel({ facets, filters, update, reset }: FacetPanelProps) {
  const legend = 'mb-2 text-[15px] font-bold text-ink-950 dark:text-ink-50';

  const toggleCategory = (slug: string) =>
    update({
      categories: filters.categories.includes(slug)
        ? filters.categories.filter((c) => c !== slug)
        : [...filters.categories, slug],
    });

  return (
    <div className="divide-y divide-ink-200 dark:divide-panel-border">
      {facets.categories.length > 0 && (
        <fieldset className="pb-5">
          <legend className={legend}>Catégorie</legend>
          <ul className="max-h-72 space-y-0.5 overflow-y-auto pr-1">
            {facets.categories.map(({ slug, name, count }) => {
              const active = filters.categories.includes(slug);
              return (
                <li key={slug}>
                  <label className="flex cursor-pointer items-center gap-2 rounded-sm py-1 text-[13px] hover:text-amazon-link-hover">
                    <input
                      type="checkbox"
                      checked={active}
                      onChange={() => toggleCategory(slug)}
                      className="h-4 w-4 shrink-0 rounded-sm border-ink-400 accent-amazon-orange"
                    />
                    <span className="flex-1 truncate text-ink-950 dark:text-ink-100">{name}</span>
                    <span className="text-[11px] text-ink-500">{count}</span>
                  </label>
                </li>
              );
            })}
          </ul>
        </fieldset>
      )}

      {facets.brands.length > 0 && (
        <fieldset className="py-5">
          <legend className={legend}>Marque</legend>
          <ul className="max-h-56 space-y-0.5 overflow-y-auto pr-1">
            {facets.brands.map(({ slug, name, count }) => {
              const active = filters.brands.includes(slug);
              return (
                <li key={slug}>
                  <label className="flex cursor-pointer items-center gap-2 rounded-sm py-1 text-[13px] hover:text-amazon-link-hover">
                    <input
                      type="checkbox"
                      checked={active}
                      onChange={() =>
                        update({
                          brands: active
                            ? filters.brands.filter((b) => b !== slug)
                            : [...filters.brands, slug],
                        })
                      }
                      className="h-4 w-4 shrink-0 rounded-sm border-ink-400 accent-amazon-orange"
                    />
                    <span className="flex-1 truncate text-ink-950 dark:text-ink-100">{name}</span>
                    <span className="text-[11px] text-ink-500">{count}</span>
                  </label>
                </li>
              );
            })}
          </ul>
        </fieldset>
      )}

      <fieldset className="py-5">
        <legend className={legend}>Prix</legend>
        <div className="flex items-center gap-1.5">
          <input
            type="number"
            min={0}
            aria-label="Prix minimum"
            placeholder={String(Math.floor(facets.price.min))}
            value={filters.minPrice ?? ''}
            onChange={(e) => update({ minPrice: e.target.value ? Number(e.target.value) : null })}
            className="h-8 w-full rounded-md border border-ink-400/80 bg-white px-2 text-[13px] text-ink-950 focus:border-amazon-orange focus:outline-none focus:ring-2 focus:ring-amazon-orange/40 dark:border-panel-border dark:bg-panel-raised dark:text-ink-100"
          />
          <span className="text-[12px] text-ink-500">à</span>
          <input
            type="number"
            min={0}
            aria-label="Prix maximum"
            placeholder={String(Math.ceil(facets.price.max))}
            value={filters.maxPrice ?? ''}
            onChange={(e) => update({ maxPrice: e.target.value ? Number(e.target.value) : null })}
            className="h-8 w-full rounded-md border border-ink-400/80 bg-white px-2 text-[13px] text-ink-950 focus:border-amazon-orange focus:outline-none focus:ring-2 focus:ring-amazon-orange/40 dark:border-panel-border dark:bg-panel-raised dark:text-ink-100"
          />
        </div>
      </fieldset>

      <fieldset className="py-5">
        <legend className={legend}>Disponibilité</legend>
        <label className="flex cursor-pointer items-center gap-2 py-1 text-[13px] text-ink-950 hover:text-amazon-link-hover dark:text-ink-100">
          <input
            type="checkbox"
            checked={filters.inStock}
            onChange={(e) => update({ inStock: e.target.checked })}
            className="h-4 w-4 rounded-sm border-ink-400 accent-amazon-orange"
          />
          En stock uniquement
        </label>
      </fieldset>

      <div className="pt-4">
        <button
          type="button"
          onClick={reset}
          className="text-[13px] text-amazon-link hover:text-amazon-link-hover hover:underline"
        >
          Réinitialiser les filtres
        </button>
      </div>
    </div>
  );
}

export default function CatalogPage() {
  const { filters, query, update, reset, hasActiveFilters } = useCatalog();
  const [filtersOpen, setFiltersOpen] = useState(false);

  const { data, isLoading, isError, error } = query;

  const handleSort = (sort: string) => update({ sort: sort as ProductSort });
  const handlePage = (page: number) => update({ page }, { keepPage: true });

  const activeCategoryNames =
    data?.facets.categories
      .filter((c) => filters.categories.includes(c.slug))
      .map((c) => c.name) ?? [];

  if (isError) {
    return (
      <div className="bg-white py-16 dark:bg-ink-950">
        <Container>
          <ErrorState error={error} title="Erreur lors du chargement" />
        </Container>
      </div>
    );
  }

  const total = data?.pagination.total ?? 0;
  const perPage = data?.pagination.per_page ?? filters.perPage;
  const currentPage = data?.pagination.page ?? filters.page;
  const start = total === 0 ? 0 : (currentPage - 1) * perPage + 1;
  const end = Math.min(currentPage * perPage, total);

  return (
    <div className="min-h-screen bg-white pb-12 dark:bg-ink-950">
      <Container className="py-3">
        {/* Fil d'Ariane */}
        <nav
          aria-label="Fil d'Ariane"
          className="flex flex-wrap items-center gap-1 text-[12px] text-ink-500 dark:text-ink-400"
        >
          <Link to="/" className="text-amazon-link hover:text-amazon-link-hover hover:underline">
            Accueil
          </Link>
          <ChevronRight className="h-3 w-3" aria-hidden="true" />
          <Link to="/catalogue" className="text-amazon-link hover:text-amazon-link-hover hover:underline">
            Catalogue
          </Link>
          {activeCategoryNames.map((name) => (
            <span key={name} className="flex items-center gap-1">
              <ChevronRight className="h-3 w-3" aria-hidden="true" />
              <span className="text-ink-950 dark:text-ink-100">{name}</span>
            </span>
          ))}
        </nav>

        {/* En-tête des résultats */}
        <div className="mt-3 flex flex-wrap items-end justify-between gap-4 border-b border-ink-200 pb-4 dark:border-panel-border">
          <div>
            <h1 className="text-[24px] font-bold leading-tight text-ink-950 dark:text-ink-50">
              {activeCategoryNames.length === 1
                ? activeCategoryNames[0]
                : filters.q
                  ? `Résultats pour « ${filters.q} »`
                  : 'Tous les résultats'}
            </h1>
            {data && (
              <p className="mt-0.5 text-[13px] text-ink-500 dark:text-ink-400">
                {total === 0
                  ? `Aucun résultat pour « ${filters.q || 'catalogue'} »`
                  : `${formatNumber(start)}-${formatNumber(end)} sur ${pluralize(total, 'résultat')}`}
                {filters.q ? ` pour « ${filters.q} »` : ''}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="tri" className="text-[13px] text-ink-600 dark:text-ink-300">
              Trier par :
            </label>
            <Select
              id="tri"
              value={filters.sort}
              onChange={(e) => handleSort(e.target.value)}
              containerClassName="w-auto"
              className="h-9 w-48 rounded-[4px] bg-[#f0f2f2] text-[13px]"
            >
              {SORT_OPTIONS.map(({ value, label }) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
            <Button
              variant="secondary"
              size="md"
              className="lg:hidden"
              leftIcon={<SlidersHorizontal className="h-4 w-4" />}
              onClick={() => setFiltersOpen((v) => !v)}
              aria-expanded={filtersOpen}
            >
              Filtres
              {hasActiveFilters && (
                <span className="ml-1 h-1.5 w-1.5 rounded-full bg-amazon-orange" aria-hidden="true" />
              )}
            </Button>
          </div>
        </div>

        <div className="mt-4 lg:grid lg:grid-cols-[230px_1fr] lg:gap-7">
          {/* Facettes */}
          {data && (
            <aside
              aria-label="Filtres"
              className={`${filtersOpen ? 'mb-6 block' : 'hidden'} lg:mb-0 lg:block`}
            >
              <div className="rounded-[4px] border border-ink-300 bg-white p-4 lg:sticky lg:top-[122px] lg:rounded-none lg:border-0 lg:border-r lg:border-ink-200 lg:bg-transparent lg:p-0 lg:pr-6 dark:border-panel-border dark:bg-panel lg:dark:border-panel-border lg:dark:bg-transparent">
                <FacetPanel facets={data.facets} filters={filters} update={update} reset={reset} />
              </div>
            </aside>
          )}

          {/* Résultats */}
          <div>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={reset}
                className="mb-3 inline-flex items-center gap-1 text-[13px] text-amazon-link hover:underline"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                Effacer tous les filtres
              </button>
            )}

            {isLoading ? (
              <div className={GRID}>
                {Array.from({ length: Math.min(filters.perPage, 12) }).map((_, i) => (
                  <Skeleton key={i} className="aspect-square rounded-[4px] border border-ink-200" />
                ))}
              </div>
            ) : !data || data.items.length === 0 ? (
              <EmptyState
                title="Aucun article trouvé"
                description={
                  hasActiveFilters
                    ? 'Modifiez vos filtres pour trouver ce que vous cherchez.'
                    : 'Le catalogue est vide.'
                }
                action={
                  hasActiveFilters ? (
                    <Button variant="secondary" size="sm" onClick={reset}>
                      Effacer les filtres
                    </Button>
                  ) : undefined
                }
              />
            ) : (
              <>
                <div className={GRID}>
                  {data.items.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>

                {data.pagination.pages > 1 && (
                  <div className="mt-10 border-t border-ink-200 pt-6 dark:border-panel-border">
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
          </div>
        </div>
      </Container>
    </div>
  );
}
