import { useNavigate } from 'react-router-dom';
import { Camera, Layers, Sparkles } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { getSuggestions } from '@/api/products';
import { Container } from '@/components/layout/Container';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { ProductCard } from '@/components/catalog/ProductCard';
import { SearchBar } from '@/components/search/SearchBar';
import { useMeta } from '@/hooks/useMeta';
import type { Product } from '@/types/api';

export default function HomePage() {
  const navigate = useNavigate();
  const { data: meta } = useMeta();

  const { data, isLoading } = useQuery({
    queryKey: ['suggestions', 'home'],
    queryFn: () => getSuggestions(8),
    staleTime: 60_000,
  });

  const handleTextSearch = (q: string) => {
    if (q.trim()) {
      navigate(`/catalogue?q=${encodeURIComponent(q.trim())}`);
    }
  };

  return (
    <>
      {/* Hero — editorial split layout */}
      <section className="relative overflow-hidden border-b border-ink-200/60 dark:border-ink-800/60">
        <Container>
          <div className="grid min-h-[520px] grid-cols-1 items-center gap-10 py-16 lg:grid-cols-[1.1fr_1fr] lg:py-24">
            {/* Left — text */}
            <div className="max-w-xl animate-fade-up">
              <p className="mb-5 font-mono text-xs uppercase tracking-[0.18em] text-clay-600 dark:text-clay-400">
                Recherche visuelle · CBIR
              </p>
              <h1 className="text-display-lg text-balance font-semibold text-ink-900 dark:text-ink-50">
                Trouvez n'importe quoi
                <br />
                <span className="font-display italic font-light text-clay-600 dark:text-clay-400">
                  d'un simple regard.
                </span>
              </h1>
              <p className="mt-6 text-pretty text-lg leading-relaxed text-ink-500 dark:text-ink-400">
                Pas de mots-clés. Pas de catégories. Juste une photo, et notre
                moteur ResNet50 parcourt {meta?.catalog.products ?? '48'} produits
                pour vous ramener les plus proches visuellement.
              </p>

              <div className="mt-8 max-w-lg">
                <SearchBar
                  onSearch={handleTextSearch}
                  placeholder="Chercher un produit…"
                />
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Button
                  variant="secondary"
                  size="lg"
                  leftIcon={<Camera className="h-[18px] w-[18px]" />}
                  onClick={() => navigate('/recherche')}
                >
                  Recherche par image
                </Button>
                <button
                  onClick={() => navigate('/catalogue')}
                  className="text-sm font-medium text-ink-500 underline-offset-4 transition-colors hover:text-ink-900 hover:underline dark:text-ink-400 dark:hover:text-ink-50"
                >
                  Parcourir le catalogue →
                </button>
              </div>
            </div>

            {/* Right — visual showcase */}
            <div className="relative hidden lg:block">
              <div className="grid grid-cols-2 gap-3">
                {/* Asymmetric image grid */}
                <div className="space-y-3">
                  {data?.items?.[0] && (
                    <div className="overflow-hidden rounded-lg">
                      <img
                        src={data.items[0].thumbnail_url || data.items[0].image_url}
                        alt={data.items[0].name}
                        className="aspect-[3/4] w-full object-cover"
                        loading="lazy"
                      />
                    </div>
                  )}
                  {data?.items?.[2] && (
                    <div className="overflow-hidden rounded-lg">
                      <img
                        src={data.items[2].thumbnail_url || data.items[2].image_url}
                        alt={data.items[2].name}
                        className="aspect-square w-full object-cover"
                        loading="lazy"
                      />
                    </div>
                  )}
                </div>
                <div className="space-y-3 pt-8">
                  {data?.items?.[1] && (
                    <div className="overflow-hidden rounded-lg">
                      <img
                        src={data.items[1].thumbnail_url || data.items[1].image_url}
                        alt={data.items[1].name}
                        className="aspect-square w-full object-cover"
                        loading="lazy"
                      />
                    </div>
                  )}
                  {data?.items?.[3] && (
                    <div className="overflow-hidden rounded-lg">
                      <img
                        src={data.items[3].thumbnail_url || data.items[3].image_url}
                        alt={data.items[3].name}
                        className="aspect-[3/4] w-full object-cover"
                        loading="lazy"
                      />
                    </div>
                  )}
                </div>
              </div>
              {/* Floating accent */}
              <div className="absolute -right-2 top-1/3 flex h-20 w-20 -rotate-6 items-center justify-center rounded-full bg-clay-600 shadow-deep">
                <Sparkles className="h-8 w-8 text-clay-50" aria-hidden="true" />
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* How it works — horizontal strip, not cards */}
      <section className="border-b border-ink-200/60 py-16 dark:border-ink-800/60">
        <Container>
          <div className="grid grid-cols-1 gap-12 sm:grid-cols-3">
            {[
              {
                step: '01',
                icon: <Camera className="h-5 w-5" />,
                title: 'Capturez',
                desc: 'Importez une image ou prenez une photo avec votre caméra.',
              },
              {
                step: '02',
                icon: <Layers className="h-5 w-5" />,
                title: 'Analysez',
                desc: 'ResNet50 extrait un vecteur de 2048 dimensions en quelques millisecondes.',
              },
              {
                step: '03',
                icon: <Sparkles className="h-5 w-5" />,
                title: 'Découvrez',
                desc: "Les produits les plus similaires s'affichent, triés par score de pertinence.",
              },
            ].map(({ step, icon, title, desc }) => (
              <div key={step} className="flex gap-4">
                <div className="flex-shrink-0">
                  <span className="font-mono text-xs font-medium text-clay-600 dark:text-clay-400">
                    {step}
                  </span>
                </div>
                <div className="flex flex-col gap-2">
                  <div className="text-ink-700 dark:text-ink-300">{icon}</div>
                  <h3 className="font-display text-lg font-medium text-ink-900 dark:text-ink-50">{title}</h3>
                  <p className="text-sm leading-relaxed text-ink-500 dark:text-ink-400">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </Container>
      </section>

      {/* Catalogue preview — editorial grid */}
      <section className="py-16">
        <Container>
          <div className="mb-8 flex items-end justify-between">
            <div>
              <h2 className="font-display text-display-sm font-medium text-ink-900 dark:text-ink-50">
                Découvrir
              </h2>
              <p className="mt-1 text-sm text-ink-500 dark:text-ink-400">
                Une sélection aléatoire du catalogue
              </p>
            </div>
            <button
              onClick={() => navigate('/catalogue')}
              className="text-sm font-medium text-ink-500 transition-colors hover:text-clay-600 dark:text-ink-400 dark:hover:text-clay-400"
            >
              Tout voir →
            </button>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <Skeleton key={i} className="aspect-[4/5] rounded-lg" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
              {(data?.items ?? []).slice(0, 8).map((product: Product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </Container>
      </section>
    </>
  );
}
