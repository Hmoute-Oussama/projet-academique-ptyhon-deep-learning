import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

export type BadgeVariant =
  | 'neutral'
  | 'brand'
  | 'success'
  | 'warning'
  | 'danger'
  | 'info'
  | 'outline';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  size?: 'sm' | 'md';
}

const VARIANTS: Record<BadgeVariant, string> = {
  neutral: 'bg-ink-200 text-ink-700 dark:bg-ink-800 dark:text-ink-200',
  brand: 'bg-[#fff3e0] text-[#7a4600] dark:bg-clay-950 dark:text-clay-200',
  success: 'bg-sage-50 text-sage-700 dark:bg-sage-900/40 dark:text-sage-300',
  warning: 'bg-[#fff8e5] text-[#7a4600] dark:bg-amber-900/40 dark:text-amber-300',
  danger: 'bg-[#fdecea] text-amazon-red dark:bg-red-900/40 dark:text-red-300',
  info: 'bg-[#e7f6f8] text-[#005f6b] dark:bg-sky-900/40 dark:text-sky-300',
  outline: 'border border-ink-300 text-ink-600 dark:border-panel-border dark:text-ink-300',
};

export function Badge({ variant = 'neutral', size = 'sm', className, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-sm font-medium',
        size === 'sm' ? 'px-1.5 py-0.5 text-[11px]' : 'px-2 py-1 text-[13px]',
        VARIANTS[variant],
        className,
      )}
      {...props}
    />
  );
}
