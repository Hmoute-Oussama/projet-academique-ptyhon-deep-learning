import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Upload } from 'lucide-react';
import { getCategories, getBrands } from '@/api/meta';
import { createAdminProduct, getAdminProduct, updateAdminProduct } from '@/api/admin';
import { getErrorMessage } from '@/api/errors';
import { Container } from '@/components/layout/Container';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { SmartImage } from '@/components/ui/SmartImage';
import { Skeleton } from '@/components/ui/Skeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { useToast } from '@/hooks/useToast';
import type { AdminProductPayload } from '@/types/api';

type FormData = Omit<AdminProductPayload, 'rating'> & { rating: string };

const DEFAULT_FORM: FormData = {
  sku: '',
  name: '',
  description: '',
  price: 0,
  currency: 'EUR',
  stock: 0,
  rating: '',
  category_slug: '',
  brand_slug: null,
  is_active: true,
};

export default function AdminProductFormPage() {
  const { id } = useParams<{ id?: string }>();
  const isEdit = !!id;
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [form, setForm] = useState<FormData>(DEFAULT_FORM);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Partial<Record<keyof FormData | 'image', string>>>({});

  useEffect(() => () => {
    if (imagePreview?.startsWith('blob:')) URL.revokeObjectURL(imagePreview);
  }, [imagePreview]);

  // Chargement du produit existant en mode édition
  const { data: existingProduct, isPending, isError, error, refetch } = useQuery({
    queryKey: ['product-edit', id],
    queryFn: () => getAdminProduct(Number(id)),
    enabled: isEdit,
  });

  // Remplir le formulaire quand le produit est chargé
  useEffect(() => {
    if (!existingProduct) return;
    setForm({
      sku: existingProduct.sku,
      name: existingProduct.name,
      description: existingProduct.description,
      price: Number(existingProduct.price.toFixed(2)),
      currency: existingProduct.currency,
      stock: existingProduct.stock,
      rating: existingProduct.rating !== null ? existingProduct.rating.toFixed(2) : '',
      category_slug: existingProduct.category?.slug ?? '',
      brand_slug: existingProduct.brand?.slug ?? null,
      is_active: existingProduct.is_active ?? true,
    });
    setImagePreview(existingProduct.image_url);
  }, [existingProduct]);

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: getCategories,
    staleTime: 5 * 60_000,
  });

  const { data: brands = [] } = useQuery({
    queryKey: ['brands'],
    queryFn: getBrands,
    staleTime: 5 * 60_000,
  });

  const mutation = useMutation({
    mutationFn: async (payload: AdminProductPayload) => {
      if (isEdit) {
        return updateAdminProduct(Number(id), payload, imageFile ?? undefined);
      }
      if (!imageFile) throw new Error("L'image est requise à la création.");
      return createAdminProduct(payload, imageFile);
    },
    onSuccess: (product) => {
      if (product.indexing_error) {
        toast({
          variant: 'warning',
          title: isEdit ? 'Produit mis à jour' : 'Produit créé',
          description: product.indexing_error,
        });
      } else {
        toast({
          variant: 'success',
          title: isEdit ? 'Produit mis à jour' : 'Produit créé',
          description: product.name,
        });
      }
      queryClient.invalidateQueries({ queryKey: ['admin', 'products'] });
      queryClient.invalidateQueries({ queryKey: ['catalog'] });
      queryClient.invalidateQueries({ queryKey: ['product'] });
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      queryClient.invalidateQueries({ queryKey: ['brands'] });
      navigate('/admin/produits');
    },
    onError: (err) => {
      toast({ variant: 'error', title: 'Erreur', description: getErrorMessage(err) });
    },
  });

  const handleImageChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setImageError('Format accepté : JPEG, PNG ou WebP.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setImageError('L’image ne doit pas dépasser 5 Mo.');
      return;
    }
    setImageFile(file);
    setImageError(null);
    const url = URL.createObjectURL(file);
    setImagePreview(url);
    e.target.value = '';
  };

  const validate = (): boolean => {
    const errs: typeof errors = {};
    const price = Number(form.price);
    const stock = Number(form.stock);
    const rating = form.rating === '' ? null : Number(form.rating);

    if (!form.sku.trim()) errs.sku = 'SKU requis';
    if (!form.name.trim()) errs.name = 'Nom requis';
    if (!Number.isFinite(price) || price <= 0) errs.price = 'Prix strictement positif requis';
    if (!Number.isInteger(stock) || stock < 0) errs.stock = 'Stock entier positif ou nul requis';
    if (!form.category_slug) errs.category_slug = 'Catégorie requise';
    if (rating !== null && (!Number.isFinite(rating) || rating < 0 || rating > 5)) {
      errs.rating = 'La note doit être comprise entre 0 et 5';
    }
    if (!isEdit && !imageFile) errs.image = 'Image requise à la création';
    setErrors(errs);
    setImageError(errs.image ?? null);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    const payload: AdminProductPayload = {
      ...form,
      price: Number(form.price),
      stock: Number(form.stock),
      rating: form.rating !== '' ? Number(form.rating) : null,
      brand_slug: form.brand_slug || null,
    };
    mutation.mutate(payload);
  };

  const field = (key: keyof FormData) => ({
    value: String(form[key] ?? ''),
    onChange: (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      setForm((prev) => ({ ...prev, [key]: e.target.value })),
    error: errors[key],
  });

  if (isEdit && isPending) {
    return (
      <Container className="max-w-2xl py-8">
        <Skeleton className="mb-6 h-8 w-64" />
        <Skeleton className="h-96 rounded-xl" />
      </Container>
    );
  }
  if (isEdit && isError) {
    return (
      <Container className="max-w-2xl py-8">
        <ErrorState error={error} title="Impossible de charger le produit" onRetry={() => refetch()} />
      </Container>
    );
  }

  return (
    <div className="py-8">
      <Container className="max-w-2xl">
        {/* En-tête */}
        <div className="mb-6 flex items-center gap-3">
          <Button
            variant="ghost"
            size="sm"
            leftIcon={<ArrowLeft className="h-4 w-4" />}
            onClick={() => navigate('/admin/produits')}
          >
            Retour
          </Button>
          <h1 className="text-xl font-bold text-ink-900 dark:text-ink-100">
            {isEdit ? 'Modifier le produit' : 'Nouveau produit'}
          </h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Image */}
          <div className="rounded-xl border border-ink-200 bg-white p-5 dark:border-ink-800 dark:bg-ink-900">
            <h2 className="mb-4 text-sm font-semibold text-ink-600 dark:text-ink-300">
              Image produit {!isEdit && <span className="text-red-500">*</span>}
            </h2>
            <div className="flex items-start gap-4">
              <div className="h-24 w-24 flex-shrink-0 overflow-hidden rounded-lg border border-ink-200 dark:border-ink-700">
                <SmartImage
                  src={imagePreview}
                  alt="Aperçu"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="flex-1">
                <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-ink-300 p-4 text-sm text-ink-500 hover:border-clay-400 hover:text-clay-600 dark:border-ink-700">
                  <Upload className="h-5 w-5" />
                  {imageFile ? imageFile.name : 'Choisir une image (JPEG, PNG, WebP)'}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="sr-only"
                    onChange={handleImageChange}
                  />
                </label>
                {imageError && <p className="mt-1 text-xs text-red-500">{imageError}</p>}
                <p className="mt-1 text-xs text-ink-400">Max 5 Mo — min 64×64 px</p>
              </div>
            </div>
          </div>

          {/* Informations de base */}
          <div className="rounded-xl border border-ink-200 bg-white p-5 dark:border-ink-800 dark:bg-ink-900">
            <h2 className="mb-4 text-sm font-semibold text-ink-600 dark:text-ink-300">
              Informations générales
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="SKU *"
                placeholder="ex. ELEC-009"
                {...field('sku')}
              />
              <div className="sm:col-span-2">
                <Input
                  label="Nom du produit *"
                  placeholder="ex. Sony WH-1000XM6"
                  {...field('name')}
                />
              </div>
              <div className="sm:col-span-2">
                <Textarea
                  label="Description"
                  placeholder="Description du produit…"
                  rows={3}
                  {...field('description')}
                />
              </div>
            </div>
          </div>

          {/* Prix & stock */}
          <div className="rounded-xl border border-ink-200 bg-white p-5 dark:border-ink-800 dark:bg-ink-900">
            <h2 className="mb-4 text-sm font-semibold text-ink-600 dark:text-ink-300">
              Prix & Stock
            </h2>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <Input
                label="Prix *"
                type="number"
                min="0.01"
                step="0.01"
                placeholder="0.00"
                {...field('price')}
              />
              <div>
                <label className="mb-1.5 block text-sm font-medium text-ink-600 dark:text-ink-300">
                  Devise
                </label>
                <Select
                  value={form.currency}
                  onChange={(e) => setForm((p) => ({ ...p, currency: e.target.value }))}
                >
                  <option value="EUR">EUR €</option>
                  <option value="USD">USD $</option>
                  <option value="GBP">GBP £</option>
                </Select>
              </div>
              <Input
                label="Stock"
                type="number"
                min={0}
                step={1}
                placeholder="0"
                {...field('stock')}
              />
              <Input
                label="Note (0–5)"
                type="number"
                min={0}
                max={5}
                step="0.01"
                placeholder="—"
                {...field('rating')}
              />
            </div>
          </div>

          {/* Catégorie & marque */}
          <div className="rounded-xl border border-ink-200 bg-white p-5 dark:border-ink-800 dark:bg-ink-900">
            <h2 className="mb-4 text-sm font-semibold text-ink-600 dark:text-ink-300">
              Classification
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-ink-600 dark:text-ink-300">
                  Catégorie *
                </label>
                <Select
                  value={form.category_slug}
                  onChange={(e) => setForm((p) => ({ ...p, category_slug: e.target.value }))}
                  error={errors.category_slug}
                >
                  <option value="">— Choisir —</option>
                  {categories.map((c) => (
                    <option key={c.slug} value={c.slug}>{c.name}</option>
                  ))}
                </Select>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-ink-600 dark:text-ink-300">
                  Marque
                </label>
                <Select
                  value={form.brand_slug ?? ''}
                  onChange={(e) => setForm((p) => ({ ...p, brand_slug: e.target.value || null }))}
                >
                  <option value="">— Aucune —</option>
                  {brands.map((b) => (
                    <option key={b.slug} value={b.slug}>{b.name}</option>
                  ))}
                </Select>
              </div>
            </div>
          </div>

          {/* Statut */}
          <div className="flex items-center gap-3 rounded-xl border border-ink-200 bg-white p-5 dark:border-ink-800 dark:bg-ink-900">
            <input
              id="is_active"
              type="checkbox"
              checked={form.is_active}
              onChange={(e) => setForm((p) => ({ ...p, is_active: e.target.checked }))}
              className="h-4 w-4 rounded border-ink-300 text-clay-600 focus:ring-clay-500"
            />
            <label htmlFor="is_active" className="text-sm font-medium text-ink-600 dark:text-ink-300">
              Produit actif (visible dans le catalogue)
            </label>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap justify-end gap-3">
            <Button
              variant="outline"
              onClick={() => navigate('/admin/produits')}
              disabled={mutation.isPending}
            >
              Annuler
            </Button>
            <Button
              type="submit"
              isLoading={mutation.isPending}
            >
              {isEdit ? 'Enregistrer les modifications' : 'Créer le produit'}
            </Button>
          </div>
        </form>
      </Container>
    </div>
  );
}
