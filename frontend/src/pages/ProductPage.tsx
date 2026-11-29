import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ChevronRight, Package, Star } from 'lucide-react';
import { getProduct } from '@/api/products';
import { isApiError } from '@/api/errors';
import { Container } from '@/components/layout/Container';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { SmartImage } from '@/components/ui/SmartImage';
import { Price } from '@/components/ui/Price';
import { ErrorState } from '@/components/ui/ErrorState';
import { ProductCard } from '@/components/catalog/ProductCard';
import { formatDate } from '@/lib/formatters';

export default function ProductPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  useEffect(() => setSelectedImage(null), [slug]);

  const { data: product, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['product', slug],
    queryFn: () => getProduct(slug!),
    enabled: !!slug,
    staleTime: 60_000,
  });

  if (isLoading) {
    return (
      <div className="bg-white py-6 dark:bg-ink-950">
        <Container>
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.4fr)_280px]">
            <Skeleton className="aspect-square rounded-lg" />
            <div className="space-y-4">
              <Skeleton className="h-8 w-3/4 rounded-md" />
              <Skeleton className="h-6 w-1/3 rounded-md" />
              <Skeleton className="h-24 rounded-md" />
              <Skeleton className="h-12 w-48 rounded-md" />
            </div>
            <Skeleton className="h-72 rounded-lg" />
          </div>
        </Container>
      </div>
    );
  }

  if (isError || !product) {
    const notFound = !error || (isApiError(error) && error.status === 404);
    return (
      <div className="bg-white py-16 dark:bg-ink-950">
        <Container>
          <ErrorState
            error={error ?? new Error("Ce produit n'existe pas ou a été supprimé.")}
            title={notFound ? 'Produit introuvable' : 'Impossible de charger le produit'}
            onRetry={notFound ? undefined : () => void refetch()}
          />
        </Container>
      </div>
    );
  }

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
          <Link to="/catalogue" className="text-amazon-link hover:text-amazon-link-hover hover:underline">
            Catalogue
          </Link>
          {product.category && (
            <>
              <ChevronRight className="h-3 w-3" aria-hidden="true" />
              <button
                type="button"
                onClick={() => navigate(`/catalogue?category=${product.category!.slug}`)}
                className="text-amazon-link hover:text-amazon-link-hover hover:underline"
              >
                {product.category.name}
              </button>
            </>
          )}
          <ChevronRight className="h-3 w-3" aria-hidden="true" />
          <span className="truncate text-ink-950 dark:text-ink-100">{product.name}</span>
        </nav>

        {/* Produit */}
        <div className="mt-5 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.4fr)_280px] xl:gap-12">
          {/* Galerie */}
          <div className="space-y-3">
            <div className="overflow-hidden rounded-[4px] border border-amazon-border bg-white dark:border-panel-border dark:bg-panel">
              <SmartImage
                src={selectedImage ?? product.image_url}
                alt={product.name}
                className="aspect-square w-full object-contain p-7"
              />
            </div>
            {product.gallery && product.gallery.length > 0 && (
              <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
                {product.gallery.map((url, i) => (
                  <button
                    key={url}
                    type="button"
                    onClick={() => setSelectedImage(url)}
                    aria-label={`Afficher la vue ${i + 2}`}
                    aria-pressed={selectedImage === url}
                    className={`h-[68px] w-[68px] flex-shrink-0 overflow-hidden rounded-md border bg-white transition-colors dark:bg-panel ${
                      selectedImage === url
                        ? 'border-amazon-orange'
                        : 'border-ink-300 hover:border-amazon-orange dark:border-panel-border'
                    }`}
                  >
                    <SmartImage
                      src={url}
                      alt={`Vue ${i + 2}`}
                      className="h-full w-full object-contain p-1"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Informations */}
          <div className="min-w-0">
            {product.category && (
              <Link
                to={`/catalogue?category=${product.category.slug}`}
                className="mb-2 inline-block text-[13px] text-amazon-link hover:text-amazon-link-hover hover:underline"
              >
                {product.category.name}
              </Link>
            )}
            {!product.is_active && (
              <span className="ml-2 rounded-[3px] bg-[#f7e5e2] px-2 py-0.5 text-[11px] font-bold text-amazon-red">
                Inactif
              </span>
            )}

            <h1 className="text-[25px] font-medium leading-[1.3] text-ink-950 dark:text-ink-50">
              {product.name}
            </h1>

            {product.brand && (
              <p className="mt-1 text-[13px] text-ink-600 dark:text-ink-300">
                Voir les articles de la marque{' '}
                <button
                  type="button"
                  onClick={() => navigate(`/catalogue?brand=${product.brand!.slug}`)}
                  className="text-amazon-link hover:text-amazon-link-hover hover:underline"
                >
                  {product.brand.name}
                </button>
              </p>
            )}

            {product.rating !== null && (
              <div className="mt-2 flex flex-wrap items-center gap-2 text-[13px]">
                <span className="flex items-center" aria-label={`Note ${product.rating.toFixed(1)} sur 5`}>
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={
                        i < Math.round(product.rating!)
                          ? 'h-4 w-4 fill-amazon-star text-amazon-star'
                          : 'h-4 w-4 fill-ink-200 text-ink-200 dark:fill-ink-700 dark:text-ink-700'
                      }
                      aria-hidden="true"
                    />
                  ))}
                </span>
                <span className="text-ink-600 dark:text-ink-300">
                  {product.rating.toFixed(1)} sur 5
                </span>
              </div>
            )}

            <hr className="my-4 border-ink-200 dark:border-panel-border" />

            <div className="flex flex-wrap items-baseline gap-2">
              <span className="text-[13px] text-ink-600 dark:text-ink-300">Prix :</span>
              <Price value={product.price} currency={product.currency} size="lg" />
            </div>
            <p className="mt-1 text-[12px] text-ink-500 dark:text-ink-400">
              Prix affiché dans le catalogue
            </p>

            <div className="mt-4 space-y-2 text-[13px]">
              <p className="flex items-center gap-2 text-ink-600 dark:text-ink-300">
                <Package className="h-4 w-4" aria-hidden="true" />
                {product.stock > 0 ? `${product.stock} en stock` : 'Rupture de stock'}
              </p>
            </div>

            <hr className="my-4 border-ink-200 dark:border-panel-border" />

            <h2 className="mb-2 text-[16px] font-bold text-ink-950 dark:text-ink-50">
              À propos de cet article
            </h2>
            <p className="text-pretty text-[14px] leading-relaxed text-ink-700 dark:text-ink-300">
              {product.description || 'Description non renseignée.'}
            </p>

            <ul className="mt-3 flex flex-col gap-1.5 text-[13px] text-ink-700 dark:text-ink-300">
              {product.category && (
                <li className="flex gap-2">
                  <span className="text-ink-400">•</span>
                  Catégorie : {product.category.name}
                </li>
              )}
              {product.brand && (
                <li className="flex gap-2">
                  <span className="text-ink-400">•</span>
                  Marque : {product.brand.name}
                </li>
              )}
              <li className="flex gap-2">
                <span className="text-ink-400">•</span>
                Référence : {product.sku}
              </li>
            </ul>

            {/* Détails */}
            <h2 className="mt-6 mb-2 text-[16px] font-bold text-ink-950 dark:text-ink-50">
              Détails du produit
            </h2>
            <dl className="overflow-hidden rounded-[4px] border border-ink-200 text-[13px] dark:border-panel-border">
              {[
                ['Référence', product.sku],
                ['Marque', product.brand?.name ?? '—'],
                ['Catégorie', product.category?.name ?? '—'],
                ['Ajouté le', formatDate(product.created_at)],
                ['Disponibilité', product.stock > 0 ? 'En stock' : 'Épuisé'],
              ].map(([label, value], i) => (
                <div
                  key={label}
                  className={`grid grid-cols-[140px_1fr] gap-3 px-3 py-2 ${
                    i % 2 === 0 ? 'bg-surface-muted dark:bg-panel-raised' : 'bg-white dark:bg-panel'
                  }`}
                >
                  <dt className="font-medium text-ink-600 dark:text-ink-300">{label}</dt>
                  <dd className="text-ink-950 dark:text-ink-100">{value}</dd>
                </div>
              ))}
            </dl>
          </div>

          {/* Informations pratiques */}
          <aside>
            <div className="rounded-[8px] border border-amazon-border bg-white p-5 dark:border-panel-border dark:bg-panel lg:sticky lg:top-[122px]">
              <Price value={product.price} currency={product.currency} size="lg" />
              <p className="mt-1 text-[12px] text-ink-500 dark:text-ink-400">
                Prix affiché dans le catalogue
              </p>

              <p
                className={`mt-4 text-[18px] font-medium ${
                  product.stock > 0 ? 'text-amazon-green' : 'text-amazon-red'
                }`}
              >
                {product.stock > 0 ? 'En stock' : 'Indisponible'}
              </p>

              <Button
                size="lg"
                fullWidth
                className="mt-4 h-10 rounded-full text-[14px]"
                onClick={() => navigate('/recherche')}
              >
                Rechercher par image
              </Button>
              <p className="mt-2 text-[12px] leading-relaxed text-ink-500 dark:text-ink-400">
                Ce catalogue ne permet pas de passer commande en ligne.
              </p>

              <dl className="mt-4 space-y-1.5 border-t border-ink-200 pt-3 text-[12px] text-ink-600 dark:border-panel-border dark:text-ink-300">
                <div className="flex justify-between gap-3">
                  <dt>Référence</dt>
                  <dd className="text-right font-medium text-ink-950 dark:text-ink-100">{product.sku}</dd>
                </div>
                {product.category && (
                  <div className="flex justify-between gap-3">
                    <dt>Catégorie</dt>
                    <dd className="text-right font-medium text-ink-950 dark:text-ink-100">
                      {product.category.name}
                    </dd>
                  </div>
                )}
              </dl>
            </div>
          </aside>
        </div>

        {/* Produits associés */}
        {product.related && product.related.length > 0 && (
          <section className="mt-10">
            <div className="rounded-lg bg-white p-5 shadow-card dark:bg-panel">
              <h2 className="mb-4 text-[19px] font-bold text-ink-950 dark:text-ink-50">
                À découvrir également
              </h2>
              <div className="no-scrollbar flex gap-6 overflow-x-auto pb-2">
                {product.related.slice(0, 6).map((relatedProduct) => (
                  <ProductCard
                    key={relatedProduct.id}
                    product={relatedProduct}
                    variant="bare"
                    className="w-[180px] shrink-0 sm:w-[205px]"
                  />
                ))}
              </div>
            </div>
          </section>
        )}
      </Container>
    </div>
  );
}
