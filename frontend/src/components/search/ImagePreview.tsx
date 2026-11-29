import { useEffect, useState } from 'react';
import { RefreshCw, X } from 'lucide-react';
import { cn } from '@/lib/cn';
import { formatBytes } from '@/lib/formatters';
import { SmartImage } from '@/components/ui/SmartImage';
import { Button } from '@/components/ui/Button';

export interface ImagePreviewProps {
  file: File;
  onReplace?: () => void;
  onCancel?: () => void;
  className?: string;
}

/** Aperçu de l'image sélectionnée, avec actions « Remplacer » et « Annuler ». */
export function ImagePreview({ file, onReplace, onCancel, className }: ImagePreviewProps) {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    const objectUrl = URL.createObjectURL(file);
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);

  return (
    <div
      className={cn(
        'flex items-center gap-4 rounded-lg border border-ink-300/70 bg-white p-3 dark:border-panel-border dark:bg-panel',
        className,
      )}
    >
      <SmartImage
        src={url}
        alt={`Aperçu de l'image sélectionnée : ${file.name}`}
        className="h-20 w-20 shrink-0 rounded-lg object-cover"
      />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="truncate text-sm font-medium text-ink-800 dark:text-ink-100" title={file.name}>
          {file.name}
        </p>
        <p className="text-xs text-ink-500 dark:text-ink-400">
          {formatBytes(file.size)} · {file.type.replace('image/', '').toUpperCase()}
        </p>
        <div className="mt-1.5 flex flex-wrap gap-2">
          {onReplace && (
            <Button
              variant="outline"
              size="sm"
              onClick={onReplace}
              leftIcon={<RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              Remplacer
            </Button>
          )}
          {onCancel && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onCancel}
              leftIcon={<X className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              Annuler
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
