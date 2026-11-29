import { Link } from 'react-router-dom';
import { Star } from 'lucide-react';
import { cn } from '@/lib/cn';
import { SmartImage } from '@/components/ui/SmartImage';
import { Price } from '@/components/ui/Price';
import type { Product } from '@/types/api';

interface ProductCardProps {
  product: Product;
  similarityPercent?: number;
  className?: string;
  variant?: 'card' | 'bare';
}

function Stars({ rating }: { rating: number }) {
  const filled = Math.round(rating * 2) / 2;
  return (
    <div className="flex items-center gap-1" aria-label={`Note ${rating.toFixed(1)} sur 5`}>
      <span className="flex items-center gap-px" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((index) => (
          <Star
            key={index}
            className={cn(
              'h-3.5 w-3.5',
              index <= filled
                ? 'fill-amazon-star text-amazon-star'
                : 'fill-ink-200 text-ink-200 dark:fill-ink-700 dark:text-ink-700',
            )}
          />
        ))}
      </span>
      <span className="text-[12px] text-amazon-link">{rating.toFixed(1)}</span>
    </div>
  );
}

export function ProductCard({
  product,
  similarityPercent,
  className,
  variant = 'card',
}: ProductCardProps) {
  return (
    <article
      className={cn(
        'group relative flex min-w-0 flex-col bg-white dark:bg-panel',
        variant === 'card'
          ? 'rounded-[4px] border border-amazon-border p-4 transition-shadow duration-200 hover:shadow-card-hover dark:border-panel-border'
          : 'p-0',
        className,
      )}
    >
      <Link
        to={`/produit/${product.slug}`}
        className="flex h-full flex-1 flex-col rounded-[2px]"
        aria-label={`Voir ${product.name}`}
      >
        <div className="relative aspect-square overflow-hidden bg-white dark:bg-panel">
          <SmartImage
            src={product.image_url || product.thumbnail_url}
            alt={product.name}
            className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-[1.03]"
          />

          {product.stock === 0 && (
            <div className="absolute inset-0 flex items-center justify-center bg-white/70 dark:bg-ink-950/60">
              <span className="rounded-[2px] bg-ink-950 px-2 py-1 text-[11px] font-bold uppercase tracking-wide text-white">
                Épuisé
              </span>
            </div>
          )}

          {similarityPercent !== undefined && (
            <div className="absolute left-0 top-2 rounded-r-[3px] bg-amazon-orange px-2 py-1 text-[11px] font-bold text-ink-950 shadow-sm">
              {similarityPercent.toFixed(0)} % de similarité
            </div>
          )}
        </div>

        <div className="flex flex-1 flex-col pt-3">
          {product.brand && (
            <span className="mb-0.5 truncate text-[12px] text-amazon-link">{product.brand.name}</span>
          )}

          <h3 className="line-clamp-2 min-h-[39px] text-[15px] leading-[1.3] text-ink-950 group-hover:text-amazon-link-hover dark:text-ink-50 dark:group-hover:text-amazon-search">
            {product.name}
          </h3>

          {product.rating !== null && (
            <div className="mt-1.5">
              <Stars rating={product.rating} />
            </div>
          )}

          <div className="mt-1.5">
            <Price value={product.price} currency={product.currency} size="md" />
          </div>

          <p
            className={cn(
              'mt-1 text-[12px]',
              product.stock > 0 ? 'text-amazon-green' : 'text-amazon-red',
            )}
          >
            {product.stock > 0 ? 'En stock' : 'Indisponible'}
          </p>
        </div>
      </Link>
    </article>
  );
}
