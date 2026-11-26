import { AlertTriangle, RefreshCw } from 'lucide-react';
import { cn } from '@/lib/cn';
import { getErrorMessage, isApiError } from '@/api/errors';
import { Button } from './Button';

export interface ErrorStateProps {
  error: unknown;
  title?: string;
  onRetry?: () => void;
  className?: string;
}

export function ErrorState({ error, title = 'Une erreur est survenue', onRetry, className }: ErrorStateProps) {
  const message = getErrorMessage(error);
  const code = isApiError(error) ? error.code : null;
  const details = isApiError(error) ? error.details : null;
  const requestId = isApiError(error) ? error.requestId : null;

  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col items-start gap-3 rounded-xl border border-red-200 bg-red-50/50 p-5 text-left dark:border-red-900/60 dark:bg-red-950/20',
        className,
      )}
    >
      <div className="flex items-center gap-2 text-red-700 dark:text-red-300">
        <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden="true" />
        <h3 className="text-base font-semibold">{title}</h3>
        {code && (
          <span className="rounded bg-red-100 px-1.5 py-0.5 font-mono text-xs text-red-700 dark:bg-red-900/60 dark:text-red-200">
            {code}
          </span>
        )}
      </div>
      <p className="text-sm text-red-700/90 dark:text-red-300/90">{message}</p>

      {details && details.length > 0 && (
        <ul className="list-inside list-disc space-y-0.5 text-xs text-red-600 dark:text-red-400">
          {details.map((detail, index) => (
            <li key={index}>
              {detail.field ? `${detail.field} : ` : ''}
              {detail.issue ?? JSON.stringify(detail.value ?? detail)}
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-wrap items-center gap-3">
        {onRetry && (
          <Button variant="outline" size="sm" onClick={onRetry} leftIcon={<RefreshCw className="h-4 w-4" />}>
            Réessayer
          </Button>
        )}
        {requestId && (
          <span className="font-mono text-xs text-ink-400">{requestId}</span>
        )}
      </div>
    </div>
  );
}
