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
        'flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-ink-300 bg-surface-muted/60 px-6 py-14 text-center dark:border-panel-border dark:bg-panel/40',
        className,
      )}
    >
      {icon && <div className="text-ink-400">{icon}</div>}
      <h3 className="text-[17px] font-bold text-ink-950 dark:text-ink-50">{title}</h3>
      {description && (
        <p className="max-w-md text-[13px] text-ink-500 dark:text-ink-400">{description}</p>
      )}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
