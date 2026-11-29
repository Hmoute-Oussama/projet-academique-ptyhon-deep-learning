import { useNavigate } from 'react-router-dom';
import { Container } from '@/components/layout/Container';
import { Button } from '@/components/ui/Button';

export default function NotFoundPage() {
  const navigate = useNavigate();
  return (
    <div className="bg-white dark:bg-ink-950">
      <Container className="flex min-h-[60vh] flex-col items-center justify-center py-20 text-center">
        <p className="mb-4 text-[96px] font-extrabold leading-none text-ink-200 dark:text-ink-800">
          404
        </p>
        <h1 className="mb-2 text-[24px] font-bold text-ink-950 dark:text-ink-50">
          Page introuvable
        </h1>
        <p className="mb-7 max-w-sm text-[14px] text-ink-500 dark:text-ink-400">
          Cette page n'existe pas ou a été déplacée.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <Button onClick={() => navigate('/')}>Accueil</Button>
          <Button variant="secondary" onClick={() => navigate('/catalogue')}>
            Catalogue
          </Button>
        </div>
      </Container>
    </div>
  );
}
