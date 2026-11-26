import { useId, useRef, useState, type ChangeEvent, type DragEvent, type KeyboardEvent } from 'react';
import { ImagePlus, UploadCloud } from 'lucide-react';
import { cn } from '@/lib/cn';

export interface ImageDropzoneProps {
  onFileSelected: (file: File) => void;
  accept?: string;
  disabled?: boolean;
  className?: string;
  /** Libellé compact pour l'intégration dans une barre compacte. */
  compact?: boolean;
  label?: string;
  hint?: string;
}

const DEFAULT_ACCEPT = 'image/jpeg,image/png,image/webp,image/bmp';

/**
 * Zone d'import par glisser-déposer **et** par sélection de fichier.
 * Le clic et le clavier sont supportés (activation Entrée/Espace).
 */
export function ImageDropzone({
  onFileSelected,
  accept = DEFAULT_ACCEPT,
  disabled = false,
  className,
  compact = false,
  label,
  hint,
}: ImageDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const describedById = useId();

  const openPicker = () => {
    if (disabled) return;
    inputRef.current?.click();
  };

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) onFileSelected(file);
    // Permet de resélectionner le même fichier.
    event.target.value = '';
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    if (disabled) return;
    const file = event.dataTransfer.files?.[0];
    if (file) onFileSelected(file);
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (!disabled) setIsDragging(true);
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      openPicker();
    }
  };

  return (
    <div className={cn('w-full', className)}>
      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-disabled={disabled || undefined}
        aria-describedby={describedById}
        onClick={openPicker}
        onKeyDown={handleKeyDown}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        className={cn(
          'group flex w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed text-center transition-colors',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay-500 focus-visible:ring-offset-2',
          compact ? 'px-4 py-5' : 'px-6 py-10',
          isDragging
            ? 'border-clay-500 bg-clay-50 dark:bg-clay-950/30'
            : 'border-ink-300 bg-surface-muted hover:border-clay-400 hover:bg-clay-50/60 dark:border-ink-700 dark:bg-ink-900/40 dark:hover:border-clay-500',
          disabled && 'cursor-not-allowed opacity-60',
        )}
      >
        {compact ? (
          <ImagePlus className="h-6 w-6 text-clay-600 dark:text-clay-400" aria-hidden="true" />
        ) : (
          <UploadCloud className="h-9 w-9 text-clay-600 dark:text-clay-400" aria-hidden="true" />
        )}
        <span className="text-sm font-semibold text-ink-800 dark:text-ink-100">
          {label ?? 'Importer une image'}
        </span>
        <span id={describedById} className="max-w-xs text-xs text-ink-500 dark:text-ink-400">
          {hint ?? 'Glissez-déposez un fichier ici, ou cliquez pour parcourir. JPEG, PNG, WebP ou BMP.'}
        </span>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="sr-only"
        disabled={disabled}
        onChange={handleInputChange}
      />
    </div>
  );
}
