import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Camera, Menu, Moon, ShieldCheck, Sun, X } from 'lucide-react';
import { cn } from '@/lib/cn';
import { useDarkMode } from '@/hooks/useDarkMode';
import { useAuth } from '@/hooks/useAuth';
import { Container } from './Container';
import { BrandLink } from './Logo';

interface NavItem {
  to: string;
  label: string;
}

const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Accueil' },
  { to: '/catalogue', label: 'Catalogue' },
  { to: '/recherche', label: 'Recherche visuelle' },
];

function navLinkClass({ isActive }: { isActive: boolean }): string {
  return cn(
    'relative px-1 py-2 text-sm font-medium transition-colors',
    'after:absolute after:bottom-0 after:left-0 after:h-px after:transition-all after:duration-300',
    isActive
      ? 'text-ink-900 after:w-full after:bg-clay-600 dark:text-ink-50 dark:after:bg-clay-400'
      : 'text-ink-500 hover:text-ink-900 after:w-0 after:bg-clay-600 dark:text-ink-400 dark:hover:text-ink-50',
  );
}

export function Header() {
  const { isDark, toggle } = useDarkMode();
  const { isAuthenticated } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  return (
    <header className="sticky top-0 z-40 border-b border-ink-200/60 bg-surface-light/80 backdrop-blur-md dark:border-ink-800/60 dark:bg-ink-950/80">
      <Container className="flex h-16 items-center justify-between gap-4">
        <BrandLink />

        <nav aria-label="Navigation principale" className="hidden items-center gap-8 md:flex">
          {NAV_ITEMS.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.to === '/'} className={navLinkClass}>
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-1">
          <Link
            to="/recherche"
            className="hidden rounded-md p-2 text-ink-500 transition-colors hover:bg-ink-100 hover:text-ink-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay-500 sm:inline-flex dark:text-ink-400 dark:hover:bg-ink-800 dark:hover:text-ink-50"
            aria-label="Recherche par image"
          >
            <Camera className="h-[18px] w-[18px]" aria-hidden="true" />
          </Link>

          <Link
            to="/admin"
            className={cn(
              'hidden rounded-md p-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay-500 sm:inline-flex',
              isAuthenticated
                ? 'text-clay-600 hover:bg-clay-50 dark:text-clay-400 dark:hover:bg-clay-950/40'
                : 'text-ink-500 hover:bg-ink-100 hover:text-ink-900 dark:text-ink-400 dark:hover:bg-ink-800 dark:hover:text-ink-50',
            )}
            aria-label="Espace administrateur"
          >
            <ShieldCheck className="h-[18px] w-[18px]" aria-hidden="true" />
          </Link>

          <button
            onClick={toggle}
            aria-label={isDark ? 'Activer le thème clair' : 'Activer le thème sombre'}
            aria-pressed={isDark}
            className="rounded-md p-2 text-ink-500 transition-colors hover:bg-ink-100 hover:text-ink-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay-500 dark:text-ink-400 dark:hover:bg-ink-800 dark:hover:text-ink-50"
          >
            {isDark ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
          </button>

          <button
            className="rounded-md p-2 text-ink-500 transition-colors hover:bg-ink-100 hover:text-ink-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay-500 md:hidden dark:text-ink-400 dark:hover:bg-ink-800 dark:hover:text-ink-50"
            onClick={() => setMobileOpen((open) => !open)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation"
            aria-label={mobileOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </Container>

      {mobileOpen && (
        <Container>
          <nav id="mobile-navigation" aria-label="Navigation mobile" className="flex flex-col gap-1 pb-4 md:hidden">
            {NAV_ITEMS.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.to === '/'} className={navLinkClass}>
                {item.label}
              </NavLink>
            ))}
            <NavLink to="/admin" className={navLinkClass}>
              Administrateur
            </NavLink>
          </nav>
        </Container>
      )}
    </header>
  );
}
