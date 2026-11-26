import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { Container } from '@/components/layout/Container';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { APP_NAME } from '@/lib/constants';

export default function AdminLoginPage() {
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [email, setEmail] = useState('admin@visioncart.local');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  if (isAuthenticated) {
    navigate('/admin', { replace: true });
    return null;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(email, password);
      toast({ variant: 'success', title: 'Connexion réussie' });
      navigate('/admin', { replace: true });
    } catch {
      toast({ variant: 'error', title: 'Échec', description: 'Email ou mot de passe incorrect.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container className="flex min-h-[80vh] flex-col items-center justify-center py-12">
      <div className="w-full max-w-sm space-y-8 rounded-2xl border border-ink-200/60 bg-white p-8 shadow-card dark:border-ink-800 dark:bg-ink-900">
        <div className="text-center">
          <div className="mx-auto mb-4 inline-flex h-12 w-12 items-center justify-center rounded-full bg-clay-50 dark:bg-clay-950/40">
            <Lock className="h-5 w-5 text-clay-600 dark:text-clay-400" aria-hidden="true" />
          </div>
          <h1 className="font-display text-xl font-medium text-ink-900 dark:text-ink-50">
            Administration
          </h1>
          <p className="mt-1 text-sm text-ink-400">{APP_NAME}</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <Input
            id="email"
            type="email"
            label="Email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="admin@visioncart.local"
          />
          <Input
            id="password"
            type="password"
            label="Mot de passe"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
          />
          <Button type="submit" fullWidth size="lg" isLoading={loading}>
            Se connecter
          </Button>
        </form>
      </div>
    </Container>
  );
}
