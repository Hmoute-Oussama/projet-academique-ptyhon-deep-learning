import { forwardRef, type InputHTMLAttributes, type ReactNode, useId } from 'react';
import { cn } from '@/lib/cn';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string | null;
  leftIcon?: ReactNode;
  rightSlot?: ReactNode;
  containerClassName?: string;
}

const FIELD_BASE =
  'w-full rounded-md border bg-white text-ink-950 placeholder:text-ink-500 transition-colors ' +
  'focus:outline-none focus:ring-2 focus:ring-amazon-orange/40 focus:border-amazon-orange ' +
  'disabled:cursor-not-allowed disabled:bg-ink-200 disabled:text-ink-500 ' +
  'dark:bg-panel-raised dark:text-ink-100 dark:placeholder:text-ink-400';

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, hint, error, leftIcon, rightSlot, className, containerClassName, id, ...props },
  ref,
) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const describedBy = [hint ? `${inputId}-hint` : null, error ? `${inputId}-error` : null]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={cn('flex w-full flex-col gap-1.5', containerClassName)}>
      {label && (
        <label htmlFor={inputId} className="text-sm font-medium text-ink-600 dark:text-ink-300">
          {label}
        </label>
      )}
      <div className="relative flex items-center">
        {leftIcon && (
          <span className="pointer-events-none absolute left-3 flex text-ink-400" aria-hidden="true">
            {leftIcon}
          </span>
        )}
        <input
          ref={ref}
          id={inputId}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy || undefined}
          className={cn(
            FIELD_BASE,
            'h-9 px-3 text-sm',
            leftIcon && 'pl-9',
            rightSlot && 'pr-10',
            error
              ? 'border-red-500 focus:ring-red-500/40 focus:border-red-500'
              : 'border-ink-400/80 dark:border-panel-border',
            className,
          )}
          {...props}
        />
        {rightSlot && <span className="absolute right-2 flex items-center">{rightSlot}</span>}
      </div>
      {hint && !error && (
        <p id={`${inputId}-hint`} className="text-xs text-ink-400">{hint}</p>
      )}
      {error && (
        <p id={`${inputId}-error`} role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
    </div>
  );
});
