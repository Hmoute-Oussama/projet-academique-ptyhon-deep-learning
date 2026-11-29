import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ChevronDown, Search, X } from 'lucide-react';
import { cn } from '@/lib/cn';

export interface SearchCategoryOption {
  slug: string;
  name: string;
}

export interface SearchBarProps {
  onSearch: (q: string) => void;
  defaultValue?: string;
  placeholder?: string;
  className?: string;
  autoFocus?: boolean;
  buttonLabel?: string | null;
  merged?: boolean;
  categoryOptions?: SearchCategoryOption[];
  category?: string;
  onCategoryChange?: (category: string) => void;
}

export function SearchBar({
  onSearch,
  defaultValue = '',
  placeholder = 'Rechercher…',
  className,
  autoFocus = false,
  buttonLabel = null,
  categoryOptions,
  category = '',
  onCategoryChange,
}: SearchBarProps) {
  const [value, setValue] = useState(defaultValue);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setValue(defaultValue);
  }, [defaultValue]);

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
      className={cn(
        'flex w-full items-stretch overflow-hidden rounded-[4px] bg-white ring-amazon-orange transition-shadow focus-within:ring-[3px]',
        className,
      )}
    >
      {categoryOptions && (
        <div className="relative hidden shrink-0 border-r border-ink-300 bg-[#f3f3f3] sm:block">
          <select
            value={category}
            onChange={(e) => onCategoryChange?.(e.target.value)}
            aria-label="Catégorie de recherche"
            className="h-full w-[132px] cursor-pointer appearance-none bg-transparent py-0 pl-3 pr-8 text-[12px] text-ink-600 outline-none hover:bg-[#e7e9ec] hover:text-ink-950"
          >
            <option value="">Toutes les catégories</option>
            {categoryOptions.map((option) => (
              <option key={option.slug} value={option.slug}>
                {option.name}
              </option>
            ))}
          </select>
          <ChevronDown
            className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-500"
            aria-hidden="true"
          />
        </div>
      )}

      <div className="relative min-w-0 flex-1">
        <input
          ref={inputRef}
          type="search"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder={placeholder}
          autoFocus={autoFocus}
          aria-label={placeholder}
          className="h-10 w-full bg-white px-3 pr-9 text-[15px] text-ink-950 outline-none placeholder:text-ink-500"
        />
        {value && (
          <button
            type="button"
            onClick={handleClear}
            aria-label="Effacer la recherche"
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-ink-500 hover:text-ink-950"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      <button
        type="submit"
        aria-label="Rechercher"
        className={cn(
          'flex h-10 shrink-0 items-center justify-center gap-1.5 bg-amazon-search px-3 text-ink-950 transition-colors hover:bg-amazon-search-hover sm:min-w-[45px]',
          buttonLabel && 'px-4 text-[13px] font-bold',
        )}
      >
        <Search className="h-5 w-5" strokeWidth={2.4} aria-hidden="true" />
        {buttonLabel && <span>{buttonLabel}</span>}
      </button>
    </form>
  );
}
