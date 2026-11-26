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

  return (
    <nav
      aria-label="Pagination"
      className={cn('flex flex-col items-center justify-between gap-3 sm:flex-row', className)}
    >
      {total !== undefined && (
        <p className="text-sm text-ink-500 dark:text-ink-400">
          {formatNumber(total)} résultat{total > 1 ? 's' : ''} — page {page} sur {pages}
        </p>
      )}
      <div className="flex items-center gap-1">
        <button
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          aria-label="Page précédente"
          className="flex h-8 w-8 items-center justify-center rounded-md border border-ink-200 text-ink-500 transition-colors hover:bg-ink-100 hover:text-ink-900 disabled:opacity-40 disabled:hover:bg-transparent dark:border-ink-700 dark:text-ink-400 dark:hover:bg-ink-800 dark:hover:text-ink-50"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        </button>

        {items.map((item, index) =>
          item === 'ellipsis' ? (
            <span key={`e-${index}`} className="px-2 text-sm text-ink-400">…</span>
          ) : (
            <button
              key={item}
              onClick={() => onPageChange(item)}
              aria-label={`Page ${item}`}
              aria-current={item === page ? 'page' : undefined}
              className={cn(
                'flex h-8 min-w-8 items-center justify-center rounded-md px-2 text-sm font-medium transition-colors',
                item === page
                  ? 'bg-ink-900 text-ink-50 dark:bg-ink-50 dark:text-ink-950'
                  : 'border border-ink-200 text-ink-500 hover:bg-ink-100 hover:text-ink-900 dark:border-ink-700 dark:text-ink-400 dark:hover:bg-ink-800 dark:hover:text-ink-50',
              )}
            >
              {item}
            </button>
          ),
        )}

        <button
          onClick={() => onPageChange(page + 1)}
          disabled={page >= pages}
          aria-label="Page suivante"
          className="flex h-8 w-8 items-center justify-center rounded-md border border-ink-200 text-ink-500 transition-colors hover:bg-ink-100 hover:text-ink-900 disabled:opacity-40 disabled:hover:bg-transparent dark:border-ink-700 dark:text-ink-400 dark:hover:bg-ink-800 dark:hover:text-ink-50"
        >
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}
