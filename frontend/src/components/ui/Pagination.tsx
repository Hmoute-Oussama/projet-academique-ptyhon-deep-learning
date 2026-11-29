import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/cn';
import { formatNumber } from '@/lib/formatters';

export interface PaginationProps {
  page: number;
  pages: number;
  total?: number;
  onPageChange: (page: number) => void;
  className?: string;
}

function buildPageList(page: number, pages: number): (number | 'ellipsis')[] {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1);
  const result: (number | 'ellipsis')[] = [1];
  const start = Math.max(2, page - 1);
  const end = Math.min(pages - 1, page + 1);
  if (start > 2) result.push('ellipsis');
  for (let i = start; i <= end; i += 1) result.push(i);
  if (end < pages - 1) result.push('ellipsis');
  result.push(pages);
  return result;
}

export function Pagination({ page, pages, total, onPageChange, className }: PaginationProps) {
  if (pages <= 1) return null;
  const items = buildPageList(page, pages);

  const arrowClass =
    'flex h-8 items-center gap-1 rounded-md px-2 text-[13px] font-medium text-amazon-link transition-colors hover:underline disabled:cursor-not-allowed disabled:text-ink-400 disabled:no-underline';

  return (
    <nav aria-label="Pagination" className={cn('flex flex-col items-center gap-2.5', className)}>
      {total !== undefined && (
        <p className="text-[13px] text-ink-500">
          {formatNumber(total)} résultat{total > 1 ? 's' : ''} — page {page} sur {pages}
        </p>
      )}
      <div className="flex flex-wrap items-center justify-center gap-1">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          className={arrowClass}
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          Précédent
        </button>

        {items.map((item, index) =>
          item === 'ellipsis' ? (
            <span key={`e-${index}`} className="px-1.5 text-sm text-ink-500">
              …
            </span>
          ) : (
            <button
              key={item}
              type="button"
              onClick={() => onPageChange(item)}
              aria-label={`Page ${item}`}
              aria-current={item === page ? 'page' : undefined}
              className={cn(
                'h-8 min-w-8 rounded-md border px-2 text-[13px] transition-colors',
                item === page
                  ? 'border-amazon-orange bg-[#fff3e0] font-bold text-ink-950'
                  : 'border-transparent text-amazon-link hover:border-ink-300 hover:bg-surface-muted',
              )}
            >
              {item}
            </button>
          ),
        )}

        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= pages}
          className={arrowClass}
        >
          Suivant
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}
