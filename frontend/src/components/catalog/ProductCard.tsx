import { Link } from 'react-router-dom';
import { Star } from 'lucide-react';
import { cn } from '@/lib/cn';
import { SmartImage } from '@/components/ui/SmartImage';
import { formatPrice } from '@/lib/formatters';
import type { Product } from '@/types/api';

interface ProductCardProps {
  product: Product;
  similarityPercent?: number;
  className?: string;
}

export function ProductCard({ product, similarityPercent, className }: ProductCardProps) {
  return (
    <article
      className={cn(
        'group relative flex flex-col bg-white dark:bg-ink-900',
        'transition-shadow duration-300 hover:shadow-card-hover',
        className,
      )}
    >
      <Link
        to={`/produit/${product.slug}`}
        className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-clay-500"
        aria-label={`Voir ${product.name}`}
      >
        {/* Image */}
        <div className="relative aspect-[4/5] overflow-hidden bg-surface-subtle dark:bg-ink-800">
          <SmartImage
            src={product.thumbnail_url || product.image_url}
            alt={product.name}
            className="h-full w-full object-cover transition-transform duration-500 ease-smooth group-hover:scale-[1.03]"
          />
          {product.stock === 0 && (
            <div className="absolute inset-0 flex items-center justify-center bg-ink-950/30">
              <span className="rounded bg-ink-50/95 px-2.5 py-1 text-[11px] font-medium text-ink-700">
                Épuisé
              </span>
            </div>
          )}
          {similarityPercent !== undefined && (
            <div className="absolute left-0 top-3 bg-clay-600 px-2 py-1 text-[11px] font-semibold text-clay-50">
              {similarityPercent.toFixed(0)}% match
            </div>
          )}
        </div>

        {/* Info */}
        <div className="flex flex-col gap-1.5 px-1 pt-3 pb-1">
          {product.category && (
            <span className="text-[11px] font-medium uppercase tracking-wide text-ink-400">
              {product.category.name}
            </span>
          )}
          <h3 className="line-clamp-2 text-[15px] font-medium leading-snug text-ink-900 transition-colors group-hover:text-clay-700 dark:text-ink-50 dark:group-hover:text-clay-400">
            {product.name}
          </h3>
          <div className="mt-1 flex items-baseline justify-between gap-2">
            <span className="font-display text-lg font-semibold text-ink-900 dark:text-ink-50">
              {formatPrice(product.price, product.currency)}
            </span>
            {product.rating !== null && (
              <span className="flex items-center gap-0.5 text-xs text-ink-400">
                <Star className="h-3 w-3 fill-clay-400 text-clay-400" aria-hidden="true" />
                {product.rating.toFixed(1)}
              </span>
            )}
          </div>
        </div>
      </Link>
    </article>
  );
}
