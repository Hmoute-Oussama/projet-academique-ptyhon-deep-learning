import { Link } from 'react-router-dom';
import { Camera, ChevronRight } from 'lucide-react';
import { APP_NAME } from '@/lib/constants';
import { Container } from './Container';
import { Logo } from './Logo';

const FOOTER_LINKS = [
  {
    title: 'VisionCart',
    links: [
      { label: "Accueil", to: '/' },
      { label: 'Tout le catalogue', to: '/catalogue' },
      { label: 'Les mieux notés', to: '/catalogue?sort=rating' },
      { label: 'Nouveautés', to: '/catalogue?sort=newest' },
    ],
  },
  {
    title: 'Rechercher',
    links: [
      { label: 'Recherche par image', to: '/recherche' },
      { label: 'Les mieux notés', to: '/catalogue?sort=rating' },
      { label: 'Prix croissants', to: '/catalogue?sort=price_asc' },
      { label: 'Prix décroissants', to: '/catalogue?sort=price_desc' },
    ],
  },
];

export function Footer() {
  const year = new Date().getFullYear();
  const footerLinks = [
    ...FOOTER_LINKS,
    {
      title: 'Administration',
      links: [
        { label: 'Tableau de bord', to: '/admin' },
        { label: 'Gérer les produits', to: '/admin/produits' },
      ],
    },
  ];

  return (
    <footer className="mt-10">
      <button
        type="button"
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        className="block w-full bg-amazon-slate-hover py-3.5 text-center text-[13px] text-white transition-colors hover:bg-amazon-slate-light"
      >
        Retour en haut
      </button>

      <div className="bg-amazon-slate text-white">
        <Container className="grid grid-cols-2 gap-x-8 gap-y-8 py-10 sm:grid-cols-3 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div className="col-span-2 sm:col-span-3 lg:col-span-1">
            <Link to="/" aria-label="VisionCart — retour à l'accueil" className="inline-block">
              <Logo />
            </Link>
            <p className="mt-4 max-w-xs text-[13px] leading-relaxed text-[#ddd]">
              Trouvez l'article qui vous ressemble grâce à la recherche visuelle et explorez
              l'ensemble du catalogue.
            </p>
            <Link
              to="/recherche"
              className="mt-4 inline-flex items-center gap-1.5 text-[13px] text-white hover:underline"
            >
              <Camera className="h-4 w-4 text-amazon-search" aria-hidden="true" />
              Essayer la recherche par image
            </Link>
          </div>

          {footerLinks.map((group) => (
            <nav key={group.title} aria-label={group.title}>
              <h2 className="mb-3 text-[16px] font-bold text-white">{group.title}</h2>
              <ul className="space-y-2">
                {group.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      to={link.to}
                      className="group inline-flex items-center gap-1 text-[13px] text-[#ddd] hover:underline"
                    >
                      {link.label}
                      <ChevronRight className="h-3 w-3 opacity-0 transition-opacity group-hover:opacity-100" aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </Container>
      </div>

      <div className="bg-amazon-navy py-7 text-center text-[11px] text-[#ddd]">
        <Container>
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
            <Link to="/catalogue" className="hover:text-white hover:underline">Catalogue</Link>
            <Link to="/recherche" className="hover:text-white hover:underline">Recherche par image</Link>
            <Link to="/admin" className="hover:text-white hover:underline">Administration</Link>
          </div>
          <p className="mt-4">© {year} {APP_NAME}. Tous droits réservés.</p>
        </Container>
      </div>
    </footer>
  );
}
