import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Camera, Menu, Moon, Sun, X } from 'lucide-react';
import { cn } from '@/lib/cn';
import { useDarkMode } from '@/hooks/useDarkMode';
import { useCategories } from '@/hooks/useMeta';
import { Container } from './Container';
import { BrandLink } from './Logo';
import { SearchBar } from '@/components/search/SearchBar';

const NAV_ITEMS = [
  { to: '/', label: 'Accueil' },
  { to: '/catalogue', label: 'Catalogue' },
  { to: '/catalogue?sort=rating', label: 'Les mieux notés' },
  { to: '/catalogue?sort=newest', label: 'Nouveautés' },
];

const TOP_LINK =
  'flex flex-col justify-center rounded-[2px] border border-transparent px-2 py-1.5 text-left leading-tight text-white transition-colors hover:border-white/70';
const TOP_LABEL = 'text-[11px] leading-[14px] text-[#ccc]';
const TOP_VALUE = 'text-[13px] font-bold leading-[15px] text-white';

export function Header() {
  const { isDark, toggle } = useDarkMode();
  const { data: categories = [] } = useCategories();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchCategory, setSearchCategory] = useState('');
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  useEffect(() => {
    setMenuOpen(false);
    setSearchCategory(new URLSearchParams(location.search).get('category') ?? '');
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!menuOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [menuOpen]);

  const activeCategories = searchParams.getAll('category');
  const onCatalog = location.pathname === '/catalogue';
  const visibleCategories = categories.filter((category) => category.product_count > 0);
  const categoryOptions = visibleCategories.map(({ slug, name }) => ({ slug, name }));

  const handleSearch = (query: string) => {
    const params = new URLSearchParams();
    if (query) params.set('q', query);
    if (searchCategory) params.set('category', searchCategory);
    navigate(params.size ? `/catalogue?${params.toString()}` : '/catalogue');
  };

  return (
    <header className="sticky top-0 z-40 shadow-panel">
      <div className="bg-amazon-navy text-white">
        <Container className="flex h-[64px] items-center gap-2 sm:gap-3">
          <BrandLink />

          <div className="hidden min-w-0 flex-1 px-1 md:block">
            <SearchBar
              onSearch={handleSearch}
              placeholder="Rechercher un article"
              defaultValue={searchParams.get('q') ?? ''}
              categoryOptions={categoryOptions}
              category={searchCategory}
              onCategoryChange={setSearchCategory}
            />
          </div>

          <div className="ml-auto flex items-center gap-0.5 md:ml-0 md:gap-1">
            <Link to="/admin" className={cn(TOP_LINK, 'hidden lg:flex')}>
              <span className={TOP_LABEL}>Espace administrateur</span>
              <span className={TOP_VALUE}>Administration</span>
            </Link>

            <Link to="/catalogue?sort=newest" className={cn(TOP_LINK, 'hidden xl:flex')}>
              <span className={TOP_LABEL}>Découvrir</span>
              <span className={TOP_VALUE}>les nouveautés</span>
            </Link>

            <Link to="/recherche" className={cn(TOP_LINK, 'hidden xl:flex')}>
              <span className={TOP_LABEL}>Recherche</span>
              <span className={cn(TOP_VALUE, 'flex items-center gap-1')}>
                <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                par image
              </span>
            </Link>

            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              aria-expanded={menuOpen}
              aria-controls="main-menu"
              aria-label={menuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
              className="rounded-[2px] border border-transparent p-2 text-white transition-colors hover:border-white/70 lg:hidden"
            >
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </Container>

        <Container className="pb-2.5 md:hidden">
          <SearchBar
            onSearch={handleSearch}
            placeholder="Rechercher un article"
            defaultValue={searchParams.get('q') ?? ''}
          />
        </Container>
      </div>

      <div className="bg-amazon-slate text-white">
        <Container className="no-scrollbar flex h-10 items-center gap-0.5 overflow-x-auto">
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-expanded={menuOpen}
            aria-controls="main-menu"
            className="mr-0.5 flex shrink-0 items-center gap-1.5 rounded-[2px] border border-transparent px-2 py-1 text-[14px] font-bold text-white transition-colors hover:border-white/70"
          >
            <Menu className="h-4 w-4" aria-hidden="true" />
            Toutes les catégories
          </button>

          {NAV_ITEMS.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="shrink-0 whitespace-nowrap rounded-[2px] border border-transparent px-2 py-1 text-[14px] text-white transition-colors hover:border-white/70"
            >
              {item.label}
            </Link>
          ))}

          <span className="mx-1 h-4 w-px shrink-0 bg-white/25" aria-hidden="true" />

          {visibleCategories.slice(0, 7).map((category) => (
            <Link
              key={category.slug}
              to={`/catalogue?category=${encodeURIComponent(category.slug)}`}
              className={cn(
                'shrink-0 whitespace-nowrap rounded-[2px] border border-transparent px-2 py-1 text-[14px] transition-colors hover:border-white/70',
                onCatalog && activeCategories.includes(category.slug) && 'border-white/60 font-bold',
              )}
            >
              {category.name}
            </Link>
          ))}

          <Link
            to="/recherche"
            className="ml-auto hidden shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[2px] border border-transparent px-2 py-1 text-[14px] font-bold text-amazon-search transition-colors hover:border-white/70 lg:flex"
          >
            <Camera className="h-4 w-4" aria-hidden="true" />
            Recherche par image
          </Link>
        </Container>
      </div>

      {menuOpen && (
        <div
          id="main-menu"
          className="absolute inset-x-0 top-full max-h-[calc(100vh-104px)] overflow-y-auto border-t border-ink-300 bg-white text-ink-950 shadow-deep dark:border-panel-border dark:bg-panel dark:text-ink-100"
        >
          <div className="bg-amazon-slate px-5 py-4 text-white sm:px-8">
            <p className="text-[18px] font-bold">Espace administrateur</p>
            <Link to="/admin" className="text-[13px] text-white hover:underline">
              Ouvrir le tableau de bord
            </Link>
          </div>
          <Container className="grid gap-8 py-6 md:grid-cols-[1fr_1fr_1.2fr]">
            <nav aria-label="Navigation principale">
              <h2 className="mb-3 text-[17px] font-bold">Navigation</h2>
              <ul className="flex flex-col gap-2">
                {NAV_ITEMS.map((item) => (
                  <li key={item.to}>
                    <Link to={item.to} className="amazon-link text-[14px]">
                      {item.label}
                    </Link>
                  </li>
                ))}
                <li>
                  <Link to="/admin" className="amazon-link text-[14px]">
                    Administration
                  </Link>
                </li>
              </ul>
            </nav>

            <nav aria-label="Recherche">
              <h2 className="mb-3 text-[17px] font-bold">Rechercher</h2>
              <ul className="flex flex-col gap-2">
                <li>
                  <Link to="/recherche" className="amazon-link text-[14px]">
                    Recherche par image
                  </Link>
                </li>
                <li>
                  <Link to="/catalogue?sort=rating" className="amazon-link text-[14px]">
                    Les mieux notés
                  </Link>
                </li>
                <li>
                  <Link to="/catalogue?sort=price_asc" className="amazon-link text-[14px]">
                    Prix croissants
                  </Link>
                </li>
                <li>
                  <Link to="/catalogue?sort=price_desc" className="amazon-link text-[14px]">
                    Prix décroissants
                  </Link>
                </li>
              </ul>
              <button
                type="button"
                onClick={toggle}
                className="mt-5 inline-flex items-center gap-2 rounded-[4px] border border-ink-300 px-3 py-2 text-[13px] hover:bg-surface-muted dark:border-panel-border dark:hover:bg-panel-raised"
              >
                {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                {isDark ? 'Activer le thème clair' : 'Activer le thème sombre'}
              </button>
            </nav>

            <nav aria-label="Rayons du catalogue">
              <h2 className="mb-3 text-[17px] font-bold">Rayons du catalogue</h2>
              <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <li>
                  <Link to="/catalogue" className="amazon-link text-[14px]">
                    Tout le catalogue
                  </Link>
                </li>
                {visibleCategories.map((category) => (
                  <li key={category.slug}>
                    <Link
                      to={`/catalogue?category=${encodeURIComponent(category.slug)}`}
                      className="amazon-link text-[14px]"
                    >
                      {category.name}
                      <span className="ml-1 text-[12px] text-ink-500">({category.product_count})</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </Container>
        </div>
      )}
    </header>
  );
}
