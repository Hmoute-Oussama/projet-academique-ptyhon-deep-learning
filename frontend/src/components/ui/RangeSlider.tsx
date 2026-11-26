import { useRef, type ChangeEvent } from 'react';
import { cn } from '@/lib/cn';
import { formatNumber } from '@/lib/formatters';

export interface RangeSliderProps {
  id?: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
  /** Formatage du libellé de valeur affiché à droite. */
  formatValue?: (value: number) => string;
  disabled?: boolean;
  className?: string;
}

/** Curseur de plage accessible avec valeur courante affichée. */
export function RangeSlider({
  id,
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  formatValue,
  disabled,
  className,
}: RangeSliderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const percent = max === min ? 0 : ((value - min) / (max - min)) * 100;

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    onChange(Number(event.target.value));
  };

  return (
    <div className={cn('flex w-full flex-col gap-2', className)}>
      <div className="flex items-center justify-between">
        <label htmlFor={id} className="text-sm font-medium text-ink-700 dark:text-ink-300">
          {label}
        </label>
        <output htmlFor={id} className="text-sm font-semibold text-clay-700 dark:text-clay-300">
          {formatValue ? formatValue(value) : formatNumber(value)}
        </output>
      </div>
      <div className="relative flex items-center">
        <div className="absolute left-0 right-0 h-1.5 rounded-full bg-ink-200 dark:bg-ink-800" />
        <div
          className="absolute left-0 h-1.5 rounded-full bg-clay-500"
          style={{ width: `${percent}%` }}
        />
        <input
          ref={inputRef}
          id={id}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          disabled={disabled}
          onChange={handleChange}
          aria-valuetext={(formatValue ? formatValue(value) : formatNumber(value)) ?? undefined}
          className={cn(
            'relative z-10 h-5 w-full cursor-pointer appearance-none bg-transparent accent-clay-600',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay-500 focus-visible:ring-offset-2 rounded-full',
            'disabled:cursor-not-allowed disabled:opacity-60',
            '[&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:appearance-none',
            '[&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-white',
            '[&::-webkit-slider-thumb]:bg-clay-600 [&::-webkit-slider-thumb]:shadow',
            '[&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:rounded-full',
            '[&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-white [&::-moz-range-thumb]:bg-clay-600',
          )}
        />
      </div>
    </div>
  );
}
