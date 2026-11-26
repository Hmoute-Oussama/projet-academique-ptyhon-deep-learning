import { useNavigate } from 'react-router-dom';
import { Container } from '@/components/layout/Container';
import { Button } from '@/components/ui/Button';

export default function NotFoundPage() {
  const navigate = useNavigate();
  return (
    <Container className="flex min-h-[60vh] flex-col items-center justify-center py-20 text-center">
      <p className="mb-6 font-display text-[120px] font-light leading-none text-ink-200 dark:text-ink-800">
        404
      </p>
      <h1 className="mb-3 font-display text-2xl font-medium text-ink-900 dark:text-ink-50">
        Page introuvable
      </h1>
      <p className="mb-8 max-w-sm text-ink-500 dark:text-ink-400">
        Cette page n'existe pas ou a été déplacée.
      </p>
      <div className="flex gap-3">
        <Button onClick={() => navigate('/')}>Accueil</Button>
        <Button variant="outline" onClick={() => navigate('/catalogue')}>
          Catalogue
        </Button>
      </div>
    </Container>
  );
}
