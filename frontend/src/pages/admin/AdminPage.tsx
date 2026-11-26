import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Database, Image, Package, RefreshCw, Tag, Users } from 'lucide-react';
import { getAdminStats, reindexAll } from '@/api/admin';
import { Container } from '@/components/layout/Container';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { formatBytes, formatNumber } from '@/lib/formatters';

export default function AdminPage() {
  const { isAuthenticated, user, logout } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [reindexing, setReindexing] = useState(false);

  if (!isAuthenticated) {
    navigate('/admin/login', { replace: true });
    return null;
  }

  const { data: stats, isLoading, refetch } = useQuery({
    queryKey: ['admin', 'stats'],
    queryFn: getAdminStats,
    enabled: isAuthenticated,
    refetchInterval: 30_000,
  });

  const handleReindex = async () => {
    setReindexing(true);
    try {
      const result = await reindexAll({ scope: 'all' });
      toast({
        variant: 'success',
        title: 'Ré-indexation terminée',
        description: `${result.processed} produit(s) en ${result.took_ms.toFixed(0)} ms`,
      });
      refetch();
    } catch {
      toast({ variant: 'error', title: 'Échec de la ré-indexation' });
    } finally {
      setReindexing(false);
    }
  };

  const stats_data = [
    { icon: <Package className="h-4 w-4 text-clay-600 dark:text-clay-400" />, label: 'Produits', value: stats?.products, sub: `${stats?.active_products ?? 0} actifs` },
    { icon: <Tag className="h-4 w-4 text-clay-600 dark:text-clay-400" />, label: 'Catégories', value: stats?.categories, sub: '' },
    { icon: <Database className="h-4 w-4 text-clay-600 dark:text-clay-400" />, label: 'Marques', value: stats?.brands, sub: '' },
    { icon: <Image className="h-4 w-4 text-clay-600 dark:text-clay-400" />, label: 'Images', value: stats?.images, sub: `${stats?.embeddings ?? 0} embeddings` },
    { icon: <Database className="h-4 w-4 text-clay-600 dark:text-clay-400" />, label: 'Vecteurs index', value: stats?.index.vectors, sub: stats?.index.backend },
    { icon: <Users className="h-4 w-4 text-clay-600 dark:text-clay-400" />, label: 'Embeddings manquants', value: stats?.missing_embeddings, sub: '' },
    { icon: <Database className="h-4 w-4 text-clay-600 dark:text-clay-400" />, label: 'Espace média', value: stats ? formatBytes(stats.disk.media_bytes) : '—', sub: '' },
  ];

  return (
    <div className="py-10">
      <Container>
        {/* Header */}
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4 border-b border-ink-200/60 pb-6 dark:border-ink-800/60">
          <div>
            <p className="mb-1 font-mono text-xs uppercase tracking-[0.18em] text-clay-600 dark:text-clay-400">
              Tableau de bord
            </p>
            <h1 className="font-display text-display font-medium text-ink-900 dark:text-ink-50">
              Bonjour, {user?.full_name ?? 'Admin'}
            </h1>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button
              variant="outline"
              size="sm"
              leftIcon={<Package className="h-4 w-4" />}
              onClick={() => navigate('/admin/produits')}
            >
              Produits
            </Button>
            <Button
              variant="outline"
              size="sm"
              leftIcon={<RefreshCw className="h-4 w-4" />}
              onClick={handleReindex}
              isLoading={reindexing}
            >
              Ré-indexer
            </Button>
            <Button variant="ghost" size="sm" onClick={logout}>
              Déconnexion
            </Button>
          </div>
        </div>

        {/* Stats */}
        {isLoading ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 7 }).map((_, i) => (
              <Skeleton key={i} className="h-24 rounded-lg" />
            ))}
          </div>
        ) : stats ? (
          <>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {stats_data.map((s) => (
                <div key={s.label} className="rounded-xl border border-ink-200/60 bg-white p-5 dark:border-ink-800/60 dark:bg-ink-900">
                  <div className="mb-3">{s.icon}</div>
                  <p className="text-xs text-ink-400">{s.label}</p>
                  <p className="mt-1 font-display text-2xl font-semibold text-ink-900 dark:text-ink-50">
                    {typeof s.value === 'number' ? formatNumber(s.value) : s.value}
                  </p>
                  {s.sub && <p className="mt-0.5 font-mono text-[11px] text-ink-400">{s.sub}</p>}
                </div>
              ))}
            </div>

            {/* Index status */}
            <div className="mt-6 rounded-xl border border-ink-200/60 bg-surface-muted p-5 dark:border-ink-800/60 dark:bg-ink-900/50">
              <h2 className="mb-4 font-display text-sm font-medium uppercase tracking-wider text-ink-500">
                État de l'index CBIR
              </h2>
              <div className="flex flex-wrap gap-x-8 gap-y-2 font-mono text-sm">
                <div>
                  <span className="text-ink-400">Backend </span>
                  <span className="font-medium text-ink-700 dark:text-ink-200">{stats.index.backend}</span>
                </div>
                <div>
                  <span className="text-ink-400">Dim </span>
                  <span className="font-medium text-ink-700 dark:text-ink-200">{stats.index.dimension}d</span>
                </div>
                <div>
                  <span className="text-ink-400">Vecteurs </span>
                  <span className="font-medium text-ink-700 dark:text-ink-200">{formatNumber(stats.index.vectors)}</span>
                </div>
                <div>
                  <span className="text-ink-400">État </span>
                  <span className={stats.index.ready ? 'text-sage-600 dark:text-sage-400' : 'text-red-600 dark:text-red-400'}>
                    {stats.index.ready ? 'Opérationnel' : 'Non disponible'}
                  </span>
                </div>
              </div>
            </div>
          </>
        ) : null}
      </Container>
    </div>
  );
}
