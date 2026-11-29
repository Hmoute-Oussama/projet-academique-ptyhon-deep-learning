import { cn } from '@/lib/cn';
import { formatPrice } from '@/lib/formatters';

export interface PriceProps {
  value: number | null | undefined;
  currency?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZES = {
  sm: { main: 'text-[16px]', sup: 'text-[11px]' },
  md: { main: 'text-[21px]', sup: 'text-[12px]' },
  lg: { main: 'text-[28px]', sup: 'text-[14px]' },
} as const;

/**
 * Prix façon Amazon : partie entière en gros, centimes et devise en exposant.
 */
export function Price({ value, currency = 'EUR', size = 'md', className }: PriceProps) {
  const formatted = formatPrice(value, currency);
  const match = formatted.match(/^(.+?)([.,]\d{1,2})(\s*\D*)$/);
  const s = SIZES[size];

  if (!match) {
    return <span className={cn('font-medium text-ink-950 dark:text-ink-50', s.main, className)}>{formatted}</span>;
  }

  const [, whole, decimals, suffix] = match;

  return (
    <span
      className={cn(
        'inline-flex items-start font-medium leading-none text-ink-950 dark:text-ink-50',
        className,
      )}
    >
      <span className={s.main}>{whole}</span>
      <span className={cn('mt-0.5 font-medium', s.sup)}>
        {decimals}
        {suffix}
      </span>
    </span>
  );
}
