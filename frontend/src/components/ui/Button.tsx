import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { Spinner, type SpinnerSize } from './Spinner';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'buy';
export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  fullWidth?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

const VARIANTS: Record<ButtonVariant, string> = {
  /* Action principale de l'interface. */
  primary:
    'rounded-full border border-amazon-yellow-border bg-amazon-yellow text-ink-950 shadow-sm hover:bg-amazon-yellow-hover active:bg-[#e8bc00]',
  /* Bouton orange « Acheter maintenant ». */
  buy: 'rounded-full border border-[#e88a00] bg-amazon-orange text-ink-950 shadow-sm hover:bg-amazon-orange-hover active:bg-[#e07f00]',
  /* Bouton blanc bordé, style Amazon. */
  secondary:
    'rounded-lg border border-ink-300 bg-white text-ink-950 shadow-sm hover:bg-surface-muted active:bg-ink-200 dark:border-panel-border dark:bg-panel dark:text-ink-100 dark:hover:bg-panel-raised',
  outline:
    'rounded-lg border border-ink-300 bg-white text-ink-950 hover:bg-surface-muted active:bg-ink-200 dark:border-panel-border dark:bg-transparent dark:text-ink-100 dark:hover:bg-panel-raised',
  ghost:
    'rounded-lg text-amazon-link hover:text-amazon-link-hover hover:underline dark:text-amazon-search',
  danger:
    'rounded-lg border border-[#8f1f03] bg-amazon-red text-white shadow-sm hover:bg-[#8f1f03] active:bg-[#7a1a02]',
};

const SIZES: Record<ButtonSize, string> = {
  sm: 'h-7 px-2.5 text-[13px] gap-1.5',
  md: 'h-8 px-3.5 text-[13px] gap-2',
  lg: 'h-10 px-5 text-[14px] gap-2',
  icon: 'h-8 w-8 p-0',
};

const SPINNER_SIZES: Record<ButtonSize, SpinnerSize> = {
  sm: 'xs',
  md: 'sm',
  lg: 'sm',
  icon: 'sm',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = 'primary',
    size = 'md',
    isLoading = false,
    fullWidth = false,
    leftIcon,
    rightIcon,
    className,
    children,
    disabled,
    type = 'button',
    ...props
  },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || isLoading}
      aria-busy={isLoading || undefined}
      className={cn(
        'inline-flex items-center justify-center font-medium transition-colors duration-150',
        'disabled:cursor-not-allowed disabled:opacity-50',
        VARIANTS[variant],
        SIZES[size],
        fullWidth && 'w-full',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amazon-orange focus-visible:ring-offset-2 focus-visible:ring-offset-surface-light dark:focus-visible:ring-offset-ink-950',
        className,
      )}
      {...props}
    >
      {isLoading ? (
        <Spinner size={SPINNER_SIZES[size]} label="Traitement en cours" />
      ) : (
        leftIcon
      )}
      {children}
      {!isLoading && rightIcon}
    </button>
  );
});
