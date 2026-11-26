import { useRef, useState, type FormEvent } from 'react';
import { Search, X } from 'lucide-react';
import { cn } from '@/lib/cn';

export interface SearchBarProps {
  onSearch: (q: string) => void;
  defaultValue?: string;
  placeholder?: string;
  className?: string;
  autoFocus?: boolean;
}

export function SearchBar({
  onSearch,
  defaultValue = '',
  placeholder = 'Rechercher…',
  className,
  autoFocus = false,
}: SearchBarProps) {
  const [value, setValue] = useState(defaultValue);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSearch(value.trim());
  };

  const handleClear = () => {
    setValue('');
    onSearch('');
    inputRef.current?.focus();
  };

  return (
    <form
      role="search"
      onSubmit={handleSubmit}
      className={cn('relative flex items-center gap-2', className)}
    >
      <div className="relative flex-1">
        <Search
          className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400"
          aria-hidden="true"
        />
        <input
          ref={inputRef}
          type="search"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder={placeholder}
          autoFocus={autoFocus}
          aria-label={placeholder}
          className={cn(
            'h-11 w-full rounded-lg border border-ink-200 bg-white pl-10 pr-10 text-sm text-ink-900',
            'placeholder:text-ink-400',
            'transition-colors focus:border-clay-500 focus:outline-none focus:ring-1 focus:ring-clay-500',
            'dark:border-ink-800 dark:bg-ink-900 dark:text-ink-100 dark:focus:border-clay-500',
          )}
        />
        {value && (
          <button
            type="button"
            onClick={handleClear}
            aria-label="Effacer la recherche"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-ink-400 hover:text-ink-700 dark:hover:text-ink-200"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>
      <button
        type="submit"
        className={cn(
          'h-11 shrink-0 rounded-lg bg-ink-900 px-5 text-sm font-medium text-ink-50',
          'transition-colors hover:bg-ink-800',
          'dark:bg-ink-50 dark:text-ink-950 dark:hover:bg-white',
        )}
      >
        Chercher
      </button>
    </form>
  );
}
