import { cn } from '@/lib/cn';

export interface SkeletonProps {
  className?: string;
  lines?: number;
  rounded?: 'sm' | 'md' | 'lg' | 'full';
}

const ROUNDED = {
  sm: 'rounded-sm',
  md: 'rounded-md',
  lg: 'rounded-lg',
  full: 'rounded-full',
} as const;

export function Skeleton({ className, lines = 1, rounded = 'md' }: SkeletonProps) {
  const base = 'animate-pulse bg-ink-100 dark:bg-ink-800';
  if (lines <= 1) {
    return <div aria-hidden="true" className={cn(base, ROUNDED[rounded], className)} />;
  }
  return (
    <div aria-hidden="true" className={cn('flex flex-col gap-2', className)}>
      {Array.from({ length: lines }).map((_, index) => (
        <div key={index} className={cn(base, ROUNDED[rounded], 'h-3', index === lines - 1 && 'w-2/3')} />
      ))}
    </div>
  );
}
