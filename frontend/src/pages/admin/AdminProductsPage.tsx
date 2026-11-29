import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Pencil, Plus, RefreshCw, Search, Trash2 } from 'lucide-react';
import { getAdminProducts, deleteAdminProduct, reindexProduct } from '@/api/admin';
import { getErrorMessage } from '@/api/errors';
import { Container } from '@/components/layout/Container';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Pagination } from '@/components/ui/Pagination';
import { SmartImage } from '@/components/ui/SmartImage';
import { Modal } from '@/components/ui/Modal';
import { useDebounce } from '@/hooks/useDebounce';
import { useToast } from '@/hooks/useToast';
import { formatPrice } from '@/lib/formatters';
import type { Product } from '@/types/api';

export default function AdminProductsPage() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [page, setPage] = useState(1);
  const [q, setQ] = useState('');
  const debouncedQ = useDebounce(q, 300);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['admin', 'products', { page, q: debouncedQ }],
    queryFn: () => getAdminProducts({ page, per_page: 20, q: debouncedQ || undefined }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => deleteAdminProduct(id),
    onSuccess: () => {
      toast({ variant: 'success', title: 'Produit supprimé' });
      setDeleteTarget(null);
      queryClient.invalidateQueries({ queryKey: ['admin', 'products'] });
      queryClient.invalidateQueries({ queryKey: ['catalog'] });
      queryClient.invalidateQueries({ queryKey: ['product'] });
    },
    onError: (err) =>
      toast({
        variant: 'error',
        title: 'Erreur lors de la suppression',
        description: getErrorMessage(err),
      }),
  });

  const reindexMutation = useMutation({
    mutationFn: (id: number) => reindexProduct(id),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['meta'] });
      toast({ variant: 'success', title: 'Ré-indexé', description: `${res.took_ms.toFixed(0)} ms` });
    },
    onError: (err) =>
      toast({
        variant: 'error',
        title: 'Erreur de ré-indexation',
        description: getErrorMessage(err),
      }),
  });

  return (
    <div className="py-10">
      <Container>
        {/* Header */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate('/admin')}
              className="inline-flex items-center gap-1 text-sm text-ink-400 transition-colors hover:text-ink-900 dark:hover:text-ink-50"
            >
              <ArrowLeft className="h-4 w-4" /> Tableau de bord
            </button>
            <span className="text-ink-300">/</span>
            <h1 className="font-display text-xl font-medium text-ink-900 dark:text-ink-50">
              Gestion des produits
            </h1>
          </div>
          <Button size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={() => navigate('/admin/produits/nouveau')}>
            Nouveau
          </Button>
        </div>

        {/* Search */}
        <div className="mb-5 max-w-sm">
          <Input
            type="search"
            value={q}
            onChange={(e) => { setQ(e.target.value); setPage(1); }}
            placeholder="Rechercher…"
            leftIcon={<Search className="h-4 w-4" />}
          />
        </div>

        {/* Table */}
        {isLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className="h-14 rounded-lg" />
            ))}
          </div>
        ) : isError ? (
          <ErrorState error={error} title="Erreur lors du chargement" onRetry={() => refetch()} />
        ) : !data || data.items.length === 0 ? (
          <EmptyState title="Aucun produit" description="Ajoutez votre premier produit." />
        ) : (
          <>
            <div className="overflow-hidden rounded-xl border border-ink-200/60 dark:border-ink-800/60">
              <table className="w-full text-sm">
                <thead className="border-b border-ink-200/60 bg-surface-muted font-mono text-[11px] uppercase tracking-wider dark:border-ink-800/60 dark:bg-ink-900/50">
                  <tr>
                    <th className="px-4 py-3 text-left font-medium text-ink-400">Produit</th>
                    <th className="hidden px-4 py-3 text-left font-medium text-ink-400 sm:table-cell">Catégorie</th>
                    <th className="px-4 py-3 text-right font-medium text-ink-400">Prix</th>
                    <th className="hidden px-4 py-3 text-center font-medium text-ink-400 md:table-cell">Stock</th>
                    <th className="hidden px-4 py-3 text-center font-medium text-ink-400 md:table-cell">Statut</th>
                    <th className="px-4 py-3 text-right font-medium text-ink-400">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-100 bg-white dark:divide-ink-800 dark:bg-ink-900">
                  {data.items.map((product) => (
                    <tr key={product.id} className="transition-colors hover:bg-surface-muted/50 dark:hover:bg-ink-800/30">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-10 flex-shrink-0 overflow-hidden rounded-md bg-surface-subtle dark:bg-ink-800">
                            <SmartImage src={product.thumbnail_url} alt={product.name} className="h-full w-full object-cover" />
                          </div>
                          <div>
                            <p className="line-clamp-1 font-medium text-ink-900 dark:text-ink-50">{product.name}</p>
                            <p className="font-mono text-[11px] text-ink-400">{product.sku}</p>
                          </div>
                        </div>
                      </td>
                      <td className="hidden px-4 py-3 text-ink-500 sm:table-cell dark:text-ink-400">
                        {product.category?.name ?? '—'}
                      </td>
                      <td className="px-4 py-3 text-right font-medium text-ink-900 dark:text-ink-50">
                        {formatPrice(product.price, product.currency)}
                      </td>
                      <td className="hidden px-4 py-3 text-center md:table-cell">
                        <span className={product.stock > 0 ? 'text-sage-600 dark:text-sage-400' : 'text-red-500'}>
                          {product.stock}
                        </span>
                      </td>
                      <td className="hidden px-4 py-3 text-center md:table-cell">
                        <Badge variant={product.is_active ? 'success' : 'danger'}>
                          {product.is_active ? 'Actif' : 'Inactif'}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-0.5">
                          <button
                            type="button"
                            onClick={() => reindexMutation.mutate(product.id)}
                            disabled={reindexMutation.isPending}
                            title="Ré-indexer"
                            className="rounded p-1.5 text-ink-400 transition-colors hover:bg-ink-100 hover:text-ink-700 dark:hover:bg-ink-800 dark:hover:text-ink-200"
                          >
                            <RefreshCw className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => navigate(`/admin/produits/${product.id}/modifier`)}
                            title="Modifier"
                            className="rounded p-1.5 text-ink-400 transition-colors hover:bg-ink-100 hover:text-ink-700 dark:hover:bg-ink-800 dark:hover:text-ink-200"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(product)}
                            title="Supprimer"
                            className="rounded p-1.5 text-ink-400 transition-colors hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-900/30 dark:hover:text-red-400"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {data.pagination.pages > 1 && (
              <div className="mt-6 flex justify-center">
                <Pagination
                  page={data.pagination.page}
                  pages={data.pagination.pages}
                  total={data.pagination.total}
                  onPageChange={setPage}
                />
              </div>
            )}
          </>
        )}
      </Container>

      <Modal open={!!deleteTarget} onClose={() => setDeleteTarget(null)} title="Confirmer la suppression">
        <div className="space-y-4">
          <p className="text-sm text-ink-600 dark:text-ink-400">
            Supprimer <strong className="text-ink-900 dark:text-ink-50">{deleteTarget?.name}</strong> ? Cette action est irréversible.
          </p>
          <div className="flex justify-end gap-3">
            <Button variant="outline" size="sm" onClick={() => setDeleteTarget(null)}>Annuler</Button>
            <Button
              variant="danger"
              size="sm"
              isLoading={deleteMutation.isPending}
              onClick={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
            >
              Supprimer
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
