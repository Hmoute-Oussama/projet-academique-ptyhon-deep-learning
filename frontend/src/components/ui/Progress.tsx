import { cn } from '@/lib/cn';

export interface ProgressProps {
  /** Valeur 0..100. Omettre pour un état indéterminé. */
  value?: number;
  label?: string;
  showValue?: boolean;
  size?: 'sm' | 'md';
  className?: string;
}

/** Barre de progression accessible (`role="progressbar"`). */
export function Progress({
  value,
  label,
  showValue = false,
  size = 'md',
  className,
}: ProgressProps) {
  const isIndeterminate = value === undefined;
  const clamped = isIndeterminate ? 0 : Math.min(100, Math.max(0, value));

  return (
    <div className={cn('flex w-full flex-col gap-1.5', className)}>
      {(label || showValue) && (
        <div className="flex items-center justify-between text-xs text-ink-600 dark:text-ink-400">
          {label && <span>{label}</span>}
          {showValue && !isIndeterminate && <span>{Math.round(clamped)} %</span>}
        </div>
      )}
      <div
        role="progressbar"
        aria-label={label ?? 'Progression'}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={isIndeterminate ? undefined : Math.round(clamped)}
        className={cn(
          'w-full overflow-hidden rounded-full bg-ink-200 dark:bg-ink-800',
          size === 'sm' ? 'h-1.5' : 'h-2.5',
        )}
      >
        <div
          className={cn(
            'h-full rounded-full bg-clay-600 transition-[width] duration-300 ease-out',
            isIndeterminate && 'w-1/3 animate-pulse',
          )}
          style={isIndeterminate ? undefined : { width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}
