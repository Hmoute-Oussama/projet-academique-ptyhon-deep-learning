import { Link } from 'react-router-dom';
import { APP_NAME } from '@/lib/constants';
import { useMeta } from '@/hooks/useMeta';
import { Container } from './Container';
import { Logo } from './Logo';

const FOOTER_LINKS = [
  { to: '/', label: 'Accueil' },
  { to: '/catalogue', label: 'Catalogue' },
  { to: '/recherche', label: 'Recherche par image' },
  { to: '/admin', label: 'Administration' },
];

export function Footer() {
  const { data: meta } = useMeta();
  const year = new Date().getFullYear();

  return (
    <footer className="mt-20 border-t border-ink-200/60 bg-surface-muted dark:border-ink-800/60 dark:bg-ink-950">
      <Container className="grid gap-12 py-14 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
        <div className="flex flex-col gap-3">
          <Logo />
          <p className="max-w-xs text-sm leading-relaxed text-ink-500 dark:text-ink-400">
            Recherchez un article par l'image. Moteur CBIR pour l'e-commerce, propulsé par ResNet50.
          </p>
        </div>

        <nav aria-label="Navigation de pied de page" className="flex flex-col gap-2.5">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-ink-400">Navigation</h2>
          {FOOTER_LINKS.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className="text-sm text-ink-500 transition-colors hover:text-clay-600 dark:text-ink-400 dark:hover:text-clay-400"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex flex-col gap-2.5">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-ink-400">Moteur</h2>
          {meta ? (
            <dl className="flex flex-col gap-1.5 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-ink-400">Extracteur</dt>
                <dd className="font-mono font-medium text-ink-600 dark:text-ink-300">{meta.engine.extractor}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-ink-400">Dimensions</dt>
                <dd className="font-mono font-medium text-ink-600 dark:text-ink-300">{meta.engine.embedding_dim}d</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-ink-400">Catalogue</dt>
                <dd className="font-mono font-medium text-ink-600 dark:text-ink-300">{meta.catalog.products} articles</dd>
              </div>
            </dl>
          ) : (
            <p className="text-sm text-ink-400">Indisponible</p>
          )}
        </div>

        <div className="flex flex-col gap-2.5">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-ink-400">Projet</h2>
          <p className="text-sm text-ink-500 dark:text-ink-400">
            Mini-projet Python pour les sciences de données.
          </p>
          <span className="font-mono text-xs text-ink-400">
            v{meta?.version ?? '1.0.0'}
          </span>
        </div>
      </Container>

      <div className="border-t border-ink-200/60 dark:border-ink-800/60">
        <Container className="flex flex-col items-center justify-between gap-2 py-5 text-xs text-ink-400 sm:flex-row">
          <p>© {year} {APP_NAME}</p>
          <p>Conçu avec React, Flask & ResNet50</p>
        </Container>
      </div>
    </footer>
  );
}
