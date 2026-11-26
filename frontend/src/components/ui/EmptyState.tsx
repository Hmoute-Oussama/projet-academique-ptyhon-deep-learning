import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({ icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div
      role="status"
      className={cn(
        'flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-ink-200 bg-surface-muted/50 px-6 py-16 text-center dark:border-ink-800 dark:bg-ink-900/30',
        className,
      )}
    >
      {icon && <div className="text-ink-300 dark:text-ink-600">{icon}</div>}
      <h3 className="font-display text-lg font-medium text-ink-700 dark:text-ink-200">{title}</h3>
      {description && (
        <p className="max-w-md text-sm text-ink-500 dark:text-ink-400">{description}</p>
      )}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
