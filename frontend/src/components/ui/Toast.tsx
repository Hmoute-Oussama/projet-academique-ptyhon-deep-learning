import { createPortal } from 'react-dom';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { cn } from '@/lib/cn';
import { useToast, type ToastItem, type ToastVariant } from '@/hooks/useToast';

const ICONS: Record<ToastVariant, typeof Info> = {
  success: CheckCircle2,
  error: XCircle,
  warning: AlertTriangle,
  info: Info,
};

const STYLES: Record<ToastVariant, string> = {
  success: 'border-emerald-200 bg-white text-emerald-800 dark:border-emerald-900 dark:bg-ink-900 dark:text-emerald-300',
  error: 'border-red-200 bg-white text-red-800 dark:border-red-900 dark:bg-ink-900 dark:text-red-300',
  warning: 'border-amber-200 bg-white text-amber-800 dark:border-amber-900 dark:bg-ink-900 dark:text-amber-300',
  info: 'border-ink-200 bg-white text-ink-800 dark:border-ink-700 dark:bg-ink-900 dark:text-ink-200',
};

const ICON_COLORS: Record<ToastVariant, string> = {
  success: 'text-emerald-500',
  error: 'text-red-500',
  warning: 'text-amber-500',
  info: 'text-clay-500',
};

function ToastCard({ item, onDismiss }: { item: ToastItem; onDismiss: (id: string) => void }) {
  const Icon = ICONS[item.variant];
  return (
    <div
      role={item.variant === 'error' ? 'alert' : 'status'}
      className={cn(
        'pointer-events-auto flex w-full items-start gap-3 rounded-xl border p-3.5 shadow-cardHover motion-safe:animate-slide-in-right',
        STYLES[item.variant],
      )}
    >
      <Icon className={cn('mt-0.5 h-5 w-5 shrink-0', ICON_COLORS[item.variant])} aria-hidden="true" />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="text-sm font-semibold">{item.title}</p>
        {item.description && (
          <p className="break-words text-xs text-ink-500 dark:text-ink-400">{item.description}</p>
        )}
      </div>
      <button
        type="button"
        onClick={() => onDismiss(item.id)}
        aria-label="Fermer la notification"
        className="-mr-1 -mt-1 rounded-md p-1 text-ink-400 transition-colors hover:bg-ink-100 hover:text-ink-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay-500 dark:hover:bg-ink-800"
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}

/** Région de toasts, rendue dans un portail. À monter une fois au niveau racine. */
export function Toaster() {
  const { toasts, dismiss } = useToast();

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div
      aria-live="polite"
      aria-atomic="false"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-[60] flex flex-col items-center gap-2 p-4 sm:inset-x-auto sm:right-0 sm:top-0 sm:bottom-auto sm:items-end sm:p-4"
    >
      {toasts.map((item) => (
        <div key={item.id} className="w-full max-w-sm">
          <ToastCard item={item} onDismiss={dismiss} />
        </div>
      ))}
    </div>,
    document.body,
  );
}
