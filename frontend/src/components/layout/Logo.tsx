import { Link } from 'react-router-dom';
import { cn } from '@/lib/cn';

export function Logo({ className }: { className?: string }) {
  return (
    <span
      className={cn('relative inline-flex flex-col items-center leading-none', className)}
      aria-hidden="true"
    >
      <span className="relative text-[25px] font-bold leading-none tracking-[-0.055em] text-white">
        visioncart
      </span>
      <svg viewBox="0 0 120 12" className="-mt-1 h-2.5 w-[92%] text-amazon-orange" fill="none">
        <path
          d="M3 3c28 9 86 9 114 0"
          stroke="currentColor"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <path
          d="M109.5 1.2 117 3l-4.4 5.2"
          stroke="currentColor"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

export function BrandLink({ className }: { className?: string }) {
  return (
    <Link
      to="/"
      className={cn(
        'flex shrink-0 items-center rounded border border-transparent px-1.5 py-1 transition-colors hover:border-white/70',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amazon-orange',
        className,
      )}
      aria-label="VisionCart — retour à l'accueil"
    >
      <Logo />
    </Link>
  );
}
