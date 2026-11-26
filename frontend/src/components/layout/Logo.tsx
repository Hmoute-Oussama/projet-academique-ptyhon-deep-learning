import { Link } from 'react-router-dom';
import { cn } from '@/lib/cn';

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn('flex items-baseline gap-2', className)}>
      <span className="font-display text-2xl font-semibold tracking-tight text-ink-900 dark:text-ink-50">
        Vision
      </span>
      <span className="font-display text-2xl font-light italic tracking-tight text-clay-600 dark:text-clay-400">
        cart
      </span>
    </span>
  );
}

export function BrandLink({ className }: { className?: string }) {
  return (
    <Link
      to="/"
      className={cn(
        'rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay-500',
        className,
      )}
      aria-label="VisionCart — retour à l'accueil"
    >
      <Logo />
    </Link>
  );
}
