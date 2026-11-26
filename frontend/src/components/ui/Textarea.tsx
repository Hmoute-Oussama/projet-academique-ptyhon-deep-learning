import { forwardRef, type TextareaHTMLAttributes, useId } from 'react';
import { cn } from '@/lib/cn';

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  hint?: string;
  error?: string | null;
  containerClassName?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { label, hint, error, className, containerClassName, id, ...props },
  ref,
) {
  const autoId = useId();
  const textareaId = id ?? autoId;
  const describedBy = [hint ? `${textareaId}-hint` : null, error ? `${textareaId}-error` : null]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={cn('flex w-full flex-col gap-1.5', containerClassName)}>
      {label && (
        <label htmlFor={textareaId} className="text-sm font-medium text-ink-600 dark:text-ink-300">
          {label}
        </label>
      )}
      <textarea
        ref={ref}
        id={textareaId}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy || undefined}
        className={cn(
          'w-full rounded-md border bg-white px-3 py-2 text-sm text-ink-900 placeholder:text-ink-400 transition-colors',
          'focus:outline-none focus:ring-1 focus:ring-clay-500 focus:border-clay-500',
          'disabled:cursor-not-allowed disabled:bg-ink-100 dark:bg-ink-900 dark:text-ink-100',
          error ? 'border-red-400 focus:ring-red-500' : 'border-ink-200 dark:border-ink-700',
          className,
        )}
        {...props}
      />
      {hint && !error && (
        <p id={`${textareaId}-hint`} className="text-xs text-ink-400">{hint}</p>
      )}
      {error && (
        <p id={`${textareaId}-error`} role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
    </div>
  );
});
