import { useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Package, Star } from 'lucide-react';
import { getProduct } from '@/api/products';
import { Container } from '@/components/layout/Container';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';
import { SmartImage } from '@/components/ui/SmartImage';
import { ErrorState } from '@/components/ui/ErrorState';
import { ProductCard } from '@/components/catalog/ProductCard';
import { formatPrice, formatDate } from '@/lib/formatters';

export default function ProductPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();

  const { data: product, isLoading, isError, error } = useQuery({
    queryKey: ['product', slug],
    queryFn: () => getProduct(slug!),
    enabled: !!slug,
    staleTime: 60_000,
  });

  if (isLoading) {
    return (
      <Container className="py-12">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-2">
          <Skeleton className="aspect-[4/5] rounded-2xl" />
          <div className="space-y-5">
            <Skeleton className="h-10 w-3/4 rounded-lg" />
            <Skeleton className="h-8 w-1/3 rounded-lg" />
            <Skeleton className="h-32 rounded-lg" />
            <Skeleton className="h-12 w-48 rounded-lg" />
          </div>
        </div>
      </Container>
    );
  }

  if (isError || !product) {
    return (
      <Container className="py-20">
        <ErrorState
          error={error ?? new Error("Ce produit n'existe pas ou a été supprimé.")}
          title="Produit introuvable"
          onRetry={() => navigate('/catalogue')}
        />
      </Container>
    );
  }

  return (
    <div className="py-10">
      <Container>
        {/* Breadcrumb */}
        <div className="mb-8 flex items-center gap-2 text-sm text-ink-400">
          <button
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-1 transition-colors hover:text-clay-600 dark:hover:text-clay-400"
          >
            <ArrowLeft className="h-4 w-4" /> Retour
          </button>
          {product.category && (
            <>
              <span>/</span>
              <button
                onClick={() => navigate(`/catalogue?category=${product.category!.slug}`)}
                className="transition-colors hover:text-clay-600 dark:hover:text-clay-400"
              >
                {product.category.name}
              </button>
            </>
          )}
          <span>/</span>
          <span className="truncate text-ink-700 dark:text-ink-200">{product.name}</span>
        </div>

        {/* Product */}
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-[1fr_1.1fr]">
          {/* Gallery */}
          <div className="space-y-3">
            <div className="overflow-hidden rounded-2xl border border-ink-200/60 bg-surface-muted dark:border-ink-800 dark:bg-ink-900">
              <SmartImage
                src={product.image_url}
                alt={product.name}
                className="aspect-[4/5] w-full object-contain"
              />
            </div>
            {product.gallery && product.gallery.length > 0 && (
              <div className="flex gap-2 overflow-x-auto pb-1">
                {product.gallery.map((url, i) => (
                  <div
                    key={i}
                    className="h-18 w-18 flex-shrink-0 overflow-hidden rounded-lg border border-ink-200 dark:border-ink-800"
                    style={{ height: '72px', width: '72px' }}
                  >
                    <SmartImage
                      src={url}
                      alt={`Vue ${i + 2}`}
                      className="h-full w-full object-cover"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Info */}
          <div className="flex flex-col gap-5 pt-2">
            {/* Tags */}
            <div className="flex flex-wrap items-center gap-2">
              {product.category && <Badge variant="brand">{product.category.name}</Badge>}
              {product.brand && <Badge variant="outline">{product.brand.name}</Badge>}
              {!product.is_active && <Badge variant="danger">Inactif</Badge>}
            </div>

            {/* Title */}
            <h1 className="font-display text-display-sm font-medium text-balance text-ink-900 dark:text-ink-50">
              {product.name}
            </h1>

            {/* Rating */}
            {product.rating !== null && (
              <div className="flex items-center gap-2">
                <div className="flex">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={`h-4 w-4 ${
                        i < Math.round(product.rating!)
                          ? 'fill-clay-400 text-clay-400'
                          : 'text-ink-200 dark:text-ink-700'
                      }`}
                    />
                  ))}
                </div>
                <span className="text-sm text-ink-400">
                  {product.rating.toFixed(1)} / 5
                </span>
              </div>
            )}

            {/* Price */}
            <div className="font-display text-display font-semibold text-ink-900 dark:text-ink-50">
              {formatPrice(product.price, product.currency)}
            </div>

            {/* Stock */}
            <div className="flex items-center gap-2 text-sm">
              <Package className="h-4 w-4 text-ink-400" aria-hidden="true" />
              {product.stock > 0 ? (
                <span className="text-sage-600 dark:text-sage-400">{product.stock} en stock</span>
              ) : (
                <span className="text-red-600 dark:text-red-400">Rupture de stock</span>
              )}
            </div>

            {/* Description */}
            <p className="max-w-prose text-pretty leading-relaxed text-ink-600 dark:text-ink-400">
              {product.description}
            </p>

            {/* Meta */}
            <div className="font-mono text-xs text-ink-400">
              Réf. {product.sku} · Ajouté le {formatDate(product.created_at)}
            </div>

            {/* Actions */}
            <div className="flex flex-wrap gap-3 pt-3">
              <Button
                size="lg"
                disabled={product.stock === 0}
                className="flex-1 min-w-[200px]"
              >
                {product.stock > 0 ? 'Ajouter au panier' : 'Indisponible'}
              </Button>
              <Button
                variant="outline"
                size="lg"
                onClick={() => navigate('/recherche')}
              >
                Trouver similaire
              </Button>
            </div>
          </div>
        </div>

        {/* Related */}
        {product.related && product.related.length > 0 && (
          <section className="mt-16 border-t border-ink-200/60 pt-12 dark:border-ink-800/60">
            <h2 className="mb-6 font-display text-display-sm font-medium text-ink-900 dark:text-ink-50">
              Vous pourriez aussi aimer
            </h2>
            <div className="grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
              {product.related.slice(0, 4).map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </section>
        )}
      </Container>
    </div>
  );
}
