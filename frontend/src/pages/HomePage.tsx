import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Camera,
  ChevronRight,
  Layers,
  Package,
  Sparkles,
  Star,
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { getProducts, getSuggestions } from '@/api/products';
import { Container } from '@/components/layout/Container';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { SmartImage } from '@/components/ui/SmartImage';
import { ProductCard } from '@/components/catalog/ProductCard';
import { useCategories, useMeta } from '@/hooks/useMeta';
import { formatPrice } from '@/lib/formatters';
import type { Product } from '@/types/api';

function HeroShowcase({ products, isLoading }: { products: Product[]; isLoading: boolean }) {
  if (isLoading) {
    return (
      <div className="relative hidden h-[390px] lg:block">
        <Skeleton className="absolute left-1/2 top-1/2 h-[330px] w-[330px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-60" />
        <Skeleton className="absolute bottom-5 left-2 h-28 w-28 rounded-[8px]" />
        <Skeleton className="absolute right-2 top-6 h-24 w-24 rounded-[8px]" />
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <div className="relative hidden h-[390px] items-center justify-center lg:flex">
        <div className="grid h-48 w-48 place-items-center rounded-full bg-white/70 shadow-panel">
          <Camera className="h-16 w-16 text-amazon-orange" aria-hidden="true" />
        </div>
      </div>
    );
  }

  const [main, secondary, tertiary] = products;

  return (
    <div className="relative hidden h-[420px] lg:block" aria-label="Sélection de produits">
      <div className="absolute left-1/2 top-1/2 h-[350px] w-[350px] -translate-x-1/2 -translate-y-1/2 rounded-full border-[28px] border-white/20 bg-[#26364a] shadow-[0_20px_60px_rgba(15,23,33,0.28)]" />
      <Link
        to={`/produit/${main.slug}`}
        className="absolute left-1/2 top-1/2 h-[360px] w-[360px] -translate-x-1/2 -translate-y-1/2 mix-blend-screen transition-transform duration-300 hover:scale-[1.02]"
        aria-label={`Découvrir ${main.name}`}
      >
        <SmartImage
          src={main.image_url}
          alt={main.name}
          className="h-full w-full object-contain drop-shadow-[0_18px_18px_rgba(0,0,0,0.22)]"
        />
      </Link>

      {secondary && (
        <Link
          to={`/produit/${secondary.slug}`}
          className="absolute bottom-2 left-0 flex h-32 w-32 items-center justify-center rounded-[8px] border border-white/25 bg-black p-3 shadow-deep transition-transform hover:-translate-y-1"
          aria-label={`Découvrir ${secondary.name}`}
        >
          <SmartImage
            src={secondary.thumbnail_url || secondary.image_url}
            alt={secondary.name}
            className="h-full w-full object-contain"
          />
        </Link>
      )}

      {tertiary && (
        <Link
          to={`/produit/${tertiary.slug}`}
          className="absolute right-0 top-7 flex h-28 w-28 items-center justify-center rounded-[8px] border border-white/25 bg-black p-3 shadow-deep transition-transform hover:-translate-y-1"
          aria-label={`Découvrir ${tertiary.name}`}
        >
          <SmartImage
            src={tertiary.thumbnail_url || tertiary.image_url}
            alt={tertiary.name}
            className="h-full w-full object-contain"
          />
        </Link>
      )}

      <Link
        to="/recherche"
        className="absolute bottom-10 right-4 flex items-center gap-2 rounded-full bg-amazon-navy px-4 py-2.5 text-[12px] font-bold text-white shadow-deep transition-colors hover:bg-amazon-slate"
      >
        <Camera className="h-4 w-4 text-amazon-search" aria-hidden="true" />
        Trouvez-le par photo
      </Link>
    </div>
  );
}

function ProductRow({
  title,
  subtitle,
  items,
  isLoading,
  onSeeAll,
}: {
  title: string;
  subtitle?: string;
  items?: Product[];
  isLoading: boolean;
  onSeeAll: () => void;
}) {
  return (
    <section className="py-2">
      <Container>
        <div className="rounded-[4px] bg-white p-5 shadow-card dark:bg-panel sm:p-6">
          <div className="mb-5 flex items-end justify-between gap-4">
            <div>
              <h2 className="text-[21px] font-bold leading-tight text-ink-950 dark:text-ink-50">
                {title}
              </h2>
              {subtitle && <p className="mt-1 text-[13px] text-ink-500 dark:text-ink-400">{subtitle}</p>}
            </div>
            <button
              type="button"
              onClick={onSeeAll}
              className="inline-flex shrink-0 items-center gap-0.5 text-[13px] text-amazon-link hover:text-amazon-link-hover hover:underline"
            >
              Voir tout
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {isLoading ? (
            <div className="no-scrollbar flex gap-5 overflow-x-auto pb-2">
              {Array.from({ length: 5 }).map((_, index) => (
                <Skeleton key={index} className="aspect-square w-[180px] shrink-0 rounded-[4px] sm:w-[200px]" />
              ))}
            </div>
          ) : (
            <div className="no-scrollbar flex gap-5 overflow-x-auto pb-2">
              {(items ?? []).slice(0, 7).map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  variant="bare"
                  className="w-[180px] shrink-0 sm:w-[200px]"
                />
              ))}
            </div>
          )}
        </div>
      </Container>
    </section>
  );
}

export default function HomePage() {
  const navigate = useNavigate();
  const { data: meta } = useMeta();
  const { data: categories = [] } = useCategories();

  const suggestions = useQuery({
    queryKey: ['suggestions', 'home'],
    queryFn: () => getSuggestions(10),
    staleTime: 60_000,
  });

  const topRated = useQuery({
    queryKey: ['products', 'top-rated'],
    queryFn: () => getProducts({ per_page: 8, sort: 'rating' }),
    staleTime: 60_000,
  });

  const newest = useQuery({
    queryKey: ['products', 'newest', 'home'],
    queryFn: () => getProducts({ per_page: 4, sort: 'newest' }),
    staleTime: 60_000,
  });

  const showcase = suggestions.data?.items ?? [];
  const topCategories = [...categories]
    .filter((category) => category.product_count > 0)
    .sort((a, b) => b.product_count - a.product_count)
    .slice(0, 4);
  const topRatedProducts = topRated.data?.items ?? [];
  const newProducts = newest.data?.items ?? [];
  const heroProducts = topRatedProducts.length >= 3 ? topRatedProducts.slice(0, 3) : showcase.slice(0, 3);

  return (
    <div className="bg-amazon-bg pb-4 dark:bg-ink-950">
      <section className="hero-glow relative overflow-hidden">
        <Container className="relative grid min-h-[430px] items-center lg:grid-cols-[1.05fr_1fr] lg:gap-8">
          <div className="relative z-10 max-w-[610px] py-12 lg:py-16">
            <p className="mb-4 inline-flex items-center gap-2 text-[12px] font-bold uppercase tracking-[0.12em] text-[#7a4600] dark:text-amazon-search">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              Bienvenue sur VisionCart
            </p>
            <h1 className="text-[36px] font-bold leading-[1.08] tracking-[-0.035em] text-ink-950 text-balance dark:text-white sm:text-[48px] lg:text-[52px]">
              Tout ce que vous cherchez,
              <br />
              <span className="text-[#7a4600] dark:text-amazon-search">à portée de regard.</span>
            </h1>
            <p className="mt-5 max-w-[540px] text-[16px] leading-relaxed text-ink-600 dark:text-ink-300 sm:text-[17px]">
              Explorez le catalogue et retrouvez en une photo les produits qui vous
              ressemblent, classés par similarité visuelle.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Button
                size="lg"
                rightIcon={<ArrowRight className="h-4 w-4" />}
                onClick={() => navigate('/catalogue')}
                className="h-11 rounded-full px-6 text-[14px]"
              >
                Découvrir le catalogue
              </Button>
              <Link
                to="/recherche"
                className="inline-flex h-11 items-center gap-2 rounded-full px-4 text-[14px] font-bold text-amazon-link hover:bg-white/50 hover:text-amazon-link-hover hover:underline dark:text-amazon-search dark:hover:bg-white/5"
              >
                <Camera className="h-[18px] w-[18px]" aria-hidden="true" />
                Rechercher par image
              </Link>
            </div>

            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-[12px] text-ink-600 dark:text-ink-300">
              <span className="flex items-center gap-1.5">
                <Package className="h-4 w-4 text-amazon-link dark:text-amazon-search" aria-hidden="true" />
                Images haute définition
              </span>
              <span className="flex items-center gap-1.5">
                <Layers className="h-4 w-4 text-amazon-link dark:text-amazon-search" aria-hidden="true" />
                Recherche visuelle avancée
              </span>
              <span className="flex items-center gap-1.5">
                <Star className="h-4 w-4 text-amazon-star" aria-hidden="true" />
                Articles mieux notés
              </span>
            </div>
          </div>

          <HeroShowcase products={heroProducts} isLoading={suggestions.isLoading && topRated.isLoading} />
        </Container>
        <div className="hero-fade pointer-events-none absolute inset-x-0 bottom-0 h-28" />
      </section>

      <section className="relative z-10 -mt-14 pb-4 sm:-mt-16">
        <Container className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
          <div className="flex min-h-[300px] flex-col rounded-[4px] bg-white p-5 shadow-card dark:bg-panel">
            <h2 className="mb-4 text-[20px] font-bold leading-tight text-ink-950 dark:text-ink-50">
              Explorer par rayon
            </h2>
            <ul className="flex flex-1 flex-col gap-1">
              {topCategories.map((category) => (
                <li key={category.slug}>
                  <Link
                    to={`/catalogue?category=${encodeURIComponent(category.slug)}`}
                    className="flex items-center justify-between gap-2 rounded-[2px] py-1.5 text-[14px] text-amazon-link hover:text-amazon-link-hover hover:underline"
                  >
                    <span className="truncate">{category.name}</span>
                    <span className="shrink-0 text-[11px] text-ink-500">{category.product_count}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <Link
              to="/catalogue"
              className="mt-3 inline-flex items-center gap-0.5 text-[13px] text-amazon-link hover:text-amazon-link-hover hover:underline"
            >
              Voir tout le catalogue
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="flex min-h-[300px] flex-col rounded-[4px] bg-white p-5 shadow-card dark:bg-panel">
            <h2 className="mb-3 text-[20px] font-bold leading-tight text-ink-950 dark:text-ink-50">
              Votre style, en une photo
            </h2>
            <Link
              to="/recherche"
              className="relative mb-3 flex h-[166px] items-center justify-center overflow-hidden rounded-[4px] bg-surface-muted dark:bg-ink-900/50"
            >
              {showcase[4] ? (
                <SmartImage
                  src={showcase[4].thumbnail_url || showcase[4].image_url}
                  alt=""
                  className="h-full w-full object-contain p-4 transition-transform duration-300 hover:scale-105"
                />
              ) : (
                <Camera className="h-14 w-14 text-ink-300" aria-hidden="true" />
              )}
              <span className="absolute bottom-3 right-3 grid h-10 w-10 place-items-center rounded-full bg-amazon-orange text-ink-950 shadow-card">
                <Camera className="h-5 w-5" aria-hidden="true" />
              </span>
            </Link>
            <p className="text-[13px] leading-snug text-ink-600 dark:text-ink-300">
              Importez une photo et découvrez les articles les plus proches du catalogue.
            </p>
            <Link
              to="/recherche"
              className="mt-3 inline-flex items-center gap-0.5 text-[13px] text-amazon-link hover:text-amazon-link-hover hover:underline"
            >
              Essayer maintenant
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="flex min-h-[300px] flex-col rounded-[4px] bg-white p-5 shadow-card dark:bg-panel">
            <h2 className="mb-4 text-[20px] font-bold leading-tight text-ink-950 dark:text-ink-50">
              Les mieux notés
            </h2>
            <ul className="flex flex-1 flex-col gap-3">
              {topRatedProducts.slice(0, 4).map((product, index) => (
                <li key={product.id}>
                  <Link
                    to={`/produit/${product.slug}`}
                    className="flex items-center gap-3 text-[13px] text-ink-950 hover:text-amazon-link-hover dark:text-ink-100"
                  >
                    <span className="w-3 shrink-0 font-bold text-amazon-link">{index + 1}</span>
                    <SmartImage
                      src={product.thumbnail_url || product.image_url}
                      alt=""
                      className="h-12 w-12 shrink-0 object-contain"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="line-clamp-2 leading-snug">{product.name}</span>
                      <span className="mt-0.5 block text-[12px] font-bold text-ink-950 dark:text-ink-100">
                        {formatPrice(product.price, product.currency)}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            <Link
              to="/catalogue?sort=rating"
              className="mt-3 inline-flex items-center gap-0.5 text-[13px] text-amazon-link hover:text-amazon-link-hover hover:underline"
            >
              Voir les mieux notés
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="flex min-h-[300px] flex-col rounded-[4px] bg-white p-5 shadow-card dark:bg-panel">
            <h2 className="mb-4 text-[20px] font-bold leading-tight text-ink-950 dark:text-ink-50">
              Dernières nouveautés
            </h2>
            <ul className="flex flex-1 flex-col gap-3">
              {newProducts.slice(0, 4).map((product) => (
                <li key={product.id}>
                  <Link
                    to={`/produit/${product.slug}`}
                    className="flex items-center gap-3 text-[13px] text-ink-950 hover:text-amazon-link-hover dark:text-ink-100"
                  >
                    <SmartImage
                      src={product.thumbnail_url || product.image_url}
                      alt=""
                      className="h-12 w-12 shrink-0 object-contain"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="line-clamp-2 leading-snug">{product.name}</span>
                      <span className="mt-0.5 block text-[12px] font-bold text-ink-950 dark:text-ink-100">
                        {formatPrice(product.price, product.currency)}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            <Link
              to="/catalogue?sort=newest"
              className="mt-3 inline-flex items-center gap-0.5 text-[13px] text-amazon-link hover:text-amazon-link-hover hover:underline"
            >
              Découvrir les nouveautés
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </Container>
      </section>

      <ProductRow
        title="Sélection du moment"
        subtitle="Une sélection d'articles à découvrir"
        items={suggestions.data?.items}
        isLoading={suggestions.isLoading}
        onSeeAll={() => navigate('/catalogue')}
      />

      <ProductRow
        title="Les mieux notés du catalogue"
        subtitle="Classement des produits selon leur note"
        items={topRated.data?.items}
        isLoading={topRated.isLoading}
        onSeeAll={() => navigate('/catalogue?sort=rating')}
      />

      <section className="py-5">
        <Container>
          <div className="grid gap-px overflow-hidden rounded-[4px] bg-ink-200 shadow-card dark:bg-panel-border sm:grid-cols-2 xl:grid-cols-4">
            {[
              {
                icon: <Package className="h-6 w-6" />,
                title: 'Images haute définition',
                text: 'Des aperçus produits détaillés',
              },
              {
                icon: <Camera className="h-6 w-6" />,
                title: 'Recherche par photo',
                text: 'Un simple clic pour trouver',
              },
              {
                icon: <Star className="h-6 w-6" />,
                title: 'Les mieux notés',
                text: 'Classement par note du catalogue',
              },
              {
                icon: <Package className="h-6 w-6" />,
                title: `${meta?.catalog.products ?? '—'} articles`,
                text: 'À explorer dans le catalogue',
              },
            ].map((item) => (
              <div
                key={item.title}
                className="flex items-center gap-4 bg-white p-5 dark:bg-panel"
              >
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[#fff3e0] text-[#7a4600] dark:bg-clay-950 dark:text-amazon-search">
                  {item.icon}
                </span>
                <div>
                  <h2 className="text-[14px] font-bold text-ink-950 dark:text-ink-50">{item.title}</h2>
                  <p className="mt-0.5 text-[12px] text-ink-500 dark:text-ink-400">{item.text}</p>
                </div>
              </div>
            ))}
          </div>
        </Container>
      </section>

      <section className="py-5">
        <Container>
          <div className="rounded-[4px] bg-white p-6 shadow-card dark:bg-panel sm:p-8">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="mb-1 text-[11px] font-bold uppercase tracking-[0.12em] text-amazon-link dark:text-amazon-search">
                  CBIR · {meta?.engine.extractor ?? 'moteur visuel'}
                </p>
                <h2 className="text-[22px] font-bold text-ink-950 dark:text-ink-50">
                  Comment fonctionne la recherche par image ?
                </h2>
              </div>
              <Link to="/recherche" className="text-[13px] text-amazon-link hover:text-amazon-link-hover hover:underline">
                Lancer une recherche
              </Link>
            </div>
            <div className="grid grid-cols-1 gap-7 sm:grid-cols-3">
              {[
                {
                  step: '1',
                  icon: <Camera className="h-5 w-5" />,
                  title: 'Importez votre photo',
                  desc: 'Choisissez une image ou utilisez directement votre caméra.',
                },
                {
                  step: '2',
                  icon: <Layers className="h-5 w-5" />,
                  title: 'Nous analysons le visuel',
                  desc: 'Le moteur extrait les caractéristiques de l’image et compare le catalogue.',
                },
                {
                  step: '3',
                  icon: <Sparkles className="h-5 w-5" />,
                  title: 'Découvrez les similaires',
                  desc: 'Les articles les plus proches sont classés par score de similarité.',
                },
              ].map(({ step, icon, title, desc }) => (
                <div key={step} className="flex gap-4">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-amazon-navy text-[14px] font-bold text-white">
                    {step}
                  </span>
                  <div>
                    <div className="mb-1 flex items-center gap-1.5 text-amazon-link dark:text-amazon-search">
                      {icon}
                      <h3 className="text-[15px] font-bold text-ink-950 dark:text-ink-50">{title}</h3>
                    </div>
                    <p className="text-[13px] leading-relaxed text-ink-500 dark:text-ink-400">{desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Container>
      </section>
    </div>
  );
}
