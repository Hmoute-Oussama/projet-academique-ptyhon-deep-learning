import { useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { Container } from '@/components/layout/Container';
import { ProductCard } from '@/components/catalog/ProductCard';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { getQueryImage } from '@/lib/queryImageStore';
import { getSearchResult } from '@/lib/searchResultStore';
import { formatDuration } from '@/lib/formatters';
import type { SearchResponse } from '@/types/api';

export default function SearchResultsPage() {
  const { state } = useLocation();
  const navigate = useNavigate();

  const result: SearchResponse | undefined = state?.result ?? getSearchResult() ?? undefined;
  const queryImageUrl = getQueryImage();

  useEffect(() => {
    if (!result) {
      navigate('/recherche', { replace: true });
    }
  }, [result, navigate]);

  if (!result) return null;

  return (
    <div className="min-h-screen bg-white pb-12 dark:bg-ink-950">
      <Container className="pt-3">
        {/* Fil d'Ariane */}
        <nav
          aria-label="Fil d'Ariane"
          className="flex flex-wrap items-center gap-1 text-[12px] text-ink-500 dark:text-ink-400"
        >
          <Link to="/" className="text-amazon-link hover:text-amazon-link-hover hover:underline">
            Accueil
          </Link>
          <ChevronRight className="h-3 w-3" aria-hidden="true" />
          <button
            type="button"
            onClick={() => navigate('/recherche')}
            className="text-amazon-link hover:text-amazon-link-hover hover:underline"
          >
            Recherche par image
          </button>
          <ChevronRight className="h-3 w-3" aria-hidden="true" />
          <span className="text-ink-950 dark:text-ink-100">Résultats</span>
        </nav>

        {/* Bandeau de requête */}
        <div className="mt-3 flex flex-col gap-4 border-b border-ink-200 pb-4 dark:border-panel-border sm:flex-row sm:items-center">
          {queryImageUrl && (
            <div className="flex-shrink-0">
              <img
                src={queryImageUrl}
                alt="Image requête"
                className="h-24 w-24 rounded-[4px] border border-amazon-border bg-white object-contain p-1 dark:border-panel-border"
              />
            </div>
          )}
          <div>
            <h1 className="text-[24px] font-bold leading-tight text-ink-950 dark:text-ink-50">
              Résultats de recherche
            </h1>
            <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-ink-500 dark:text-ink-400">
              <span>
                {result.returned} sur {result.candidates} candidats
              </span>
              <span aria-hidden="true">·</span>
              <span>{formatDuration(result.took_ms)}</span>
              <span aria-hidden="true">·</span>
              <span className="text-ink-700 dark:text-ink-200">{result.engine.extractor}</span>
              {result.query.text && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="italic">« {result.query.text} »</span>
                </>
              )}
            </p>
            <button
              type="button"
              onClick={() => navigate('/recherche')}
              className="mt-1 text-[13px] text-amazon-link hover:text-amazon-link-hover hover:underline"
            >
              Lancer une nouvelle recherche
            </button>
          </div>
        </div>

        {/* Résultats */}
        {result.results.length === 0 ? (
          <div className="mt-8">
            <EmptyState
              title="Aucun résultat trouvé"
              description={result.message ?? "Aucun article suffisamment proche n'a été trouvé dans le catalogue."}
              action={
                <Button variant="secondary" size="sm" onClick={() => navigate('/recherche')}>
                  Nouvelle recherche
                </Button>
              }
            />
          </div>
        ) : (
          <>
            {result.message && (
              <div className="mt-5 rounded-[4px] border border-[#f2cc8f] bg-[#fff8e5] px-4 py-3 text-[13px] text-[#7a4600] dark:border-clay-800 dark:bg-clay-950/40 dark:text-amazon-search">
                {result.message}
              </div>
            )}
            <div className="mt-6 grid grid-cols-2 gap-5 sm:grid-cols-3 xl:grid-cols-4">
              {result.results.map((item) => (
                <ProductCard
                  key={item.product.id}
                  product={item.product}
                  similarityPercent={item.similarity_percent}
                />
              ))}
            </div>
          </>
        )}
      </Container>
    </div>
  );
}
