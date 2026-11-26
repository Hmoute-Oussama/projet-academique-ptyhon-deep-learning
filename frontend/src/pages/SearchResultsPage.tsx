import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Container } from '@/components/layout/Container';
import { ProductCard } from '@/components/catalog/ProductCard';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { getQueryImage } from '@/lib/queryImageStore';
import { formatDuration } from '@/lib/formatters';
import type { SearchResponse } from '@/types/api';

export default function SearchResultsPage() {
  const { state } = useLocation();
  const navigate = useNavigate();

  const result: SearchResponse | undefined = state?.result;
  const queryImageUrl = getQueryImage();

  useEffect(() => {
    if (!result) {
      navigate('/recherche', { replace: true });
    }
  }, [result, navigate]);

  if (!result) return null;

  return (
    <div className="py-12">
      <Container>
        {/* Back */}
        <button
          onClick={() => navigate('/recherche')}
          className="mb-8 inline-flex items-center gap-1.5 text-sm font-medium text-ink-400 transition-colors hover:text-ink-900 dark:hover:text-ink-50"
        >
          <ArrowLeft className="h-4 w-4" />
          Nouvelle recherche
        </button>

        {/* Query panel */}
        <div className="mb-10 flex flex-col gap-5 border-b border-ink-200/60 pb-8 sm:flex-row dark:border-ink-800/60">
          {queryImageUrl && (
            <div className="flex-shrink-0">
              <img
                src={queryImageUrl}
                alt="Image requête"
                className="h-28 w-28 rounded-lg border border-ink-200 object-cover dark:border-ink-800"
              />
            </div>
          )}
          <div className="flex flex-col justify-center gap-2">
            <h1 className="font-display text-2xl font-medium text-ink-900 dark:text-ink-50">
              Résultats de recherche
            </h1>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-xs text-ink-400">
              <span>{formatDuration(result.took_ms)}</span>
              <span>·</span>
              <span>{result.returned} sur {result.candidates} candidats</span>
              <span>·</span>
              <span className="text-ink-500 dark:text-ink-300">{result.engine.extractor}</span>
              {result.query.text && (
                <>
                  <span>·</span>
                  <span className="italic">« {result.query.text} »</span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Results */}
        {result.results.length === 0 ? (
          <EmptyState
            title="Aucun résultat trouvé"
            description={result.message ?? "Aucun article suffisamment proche n'a été trouvé dans le catalogue."}
            action={
              <Button variant="outline" size="sm" onClick={() => navigate('/recherche')}>
                Nouvelle recherche
              </Button>
            }
          />
        ) : (
          <>
            {result.message && (
              <div className="mb-6 border-l-2 border-clay-400 bg-clay-50/50 px-4 py-3 text-sm text-clay-700 dark:bg-clay-950/20 dark:text-clay-300">
                {result.message}
              </div>
            )}
            <div className="grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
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
