import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Container } from '@/components/layout/Container';
import { ImageDropzone } from '@/components/search/ImageDropzone';
import { ImagePreview } from '@/components/search/ImagePreview';
import { CameraCapture } from '@/components/search/CameraCapture';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useImageSearch } from '@/hooks/useImageSearch';
import { useToast } from '@/hooks/useToast';
import { useMeta } from '@/hooks/useMeta';
import { DEFAULT_TOP_K } from '@/lib/constants';

export default function SearchPage() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { data: meta } = useMeta();

  const [file, setFile] = useState<File | null>(null);
  const [queryText, setQueryText] = useState('');
  const [topK, setTopK] = useState(DEFAULT_TOP_K);

  const maxBytes = meta?.limits.max_upload_bytes ?? 5 * 1024 * 1024;
  const allowedMimes = meta?.limits.allowed_mimes ?? ['image/jpeg', 'image/png', 'image/webp', 'image/bmp'];
  const minDim = meta?.limits.min_dimension ?? 64;

  const { run, mutation } = useImageSearch({
    maxBytes,
    allowedMimes: [...allowedMimes],
    minDimension: minDim,
  });

  const handleSearch = async () => {
    if (!file) {
      toast({ variant: 'warning', title: 'Aucune image', description: 'Importez ou photographiez un article.' });
      return;
    }
    try {
      const result = await run({
        file,
        q: queryText.trim() || undefined,
        top_k: topK,
      });
      navigate('/resultats', { state: { result } });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erreur lors de la recherche.';
      toast({ variant: 'error', title: 'Échec de la recherche', description: msg });
    }
  };

  return (
    <div className="py-16">
      <Container size="sm">
        {/* Heading */}
        <div className="mb-10 text-center">
          <p className="mb-3 font-mono text-xs uppercase tracking-[0.18em] text-clay-600 dark:text-clay-400">
            Recherche visuelle
          </p>
          <h1 className="font-display text-display font-medium text-ink-900 dark:text-ink-50">
            Montrez-nous l'objet.
          </h1>
          <p className="mx-auto mt-4 max-w-md text-pretty text-ink-500 dark:text-ink-400">
            Notre moteur CBIR analyse votre image et trouve les articles les
            plus similaires dans le catalogue.
          </p>
        </div>

        {/* Search panel */}
        <div className="space-y-7 rounded-2xl border border-ink-200/70 bg-white p-7 shadow-card dark:border-ink-800 dark:bg-ink-900">
          {/* Upload zone */}
          {file ? (
            <ImagePreview
              file={file}
              onReplace={() => setFile(null)}
              onCancel={() => setFile(null)}
            />
          ) : (
            <div className="space-y-3">
              <ImageDropzone
                onFileSelected={setFile}
                accept={allowedMimes.join(',')}
                label="Importer une image"
                hint={`JPEG, PNG, WebP · max ${Math.round(maxBytes / 1024 / 1024)} Mo`}
              />
              <div className="flex justify-center">
                <CameraCapture
                  onCapture={(f) => setFile(f)}
                  label="Utiliser la caméra"
                  variant="outline"
                  size="sm"
                />
              </div>
            </div>
          )}

          {/* Text (optional, secondary) */}
          <div>
            <label htmlFor="query-text" className="mb-2 block text-sm font-medium text-ink-600 dark:text-ink-300">
              Mots-clés <span className="font-normal text-ink-400">(optionnel — recherche hybride)</span>
            </label>
            <Input
              id="query-text"
              type="text"
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              placeholder="ex. casque bluetooth rouge"
            />
          </div>

          {/* Top-K slider */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <label htmlFor="top-k" className="text-sm font-medium text-ink-600 dark:text-ink-300">
                Nombre de résultats
              </label>
              <span className="font-mono text-sm font-medium text-ink-900 dark:text-ink-50">{topK}</span>
            </div>
            <input
              id="top-k"
              type="range"
              min={1}
              max={meta?.limits.max_top_k ?? 60}
              step={1}
              value={topK}
              onChange={(e) => setTopK(Number(e.target.value))}
              className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-ink-200 accent-clay-600 dark:bg-ink-700"
            />
            <div className="mt-1 flex justify-between font-mono text-[11px] text-ink-400">
              <span>1</span>
              <span>{meta?.limits.max_top_k ?? 60}</span>
            </div>
          </div>

          {/* CTA */}
          <Button
            fullWidth
            size="lg"
            onClick={handleSearch}
            isLoading={mutation.isPending}
            disabled={!file || mutation.isPending}
          >
            {mutation.isPending ? 'Analyse en cours…' : 'Lancer la recherche'}
          </Button>
        </div>

        {/* Engine footer */}
        {meta && (
          <div className="mt-6 flex items-center justify-center gap-3 font-mono text-[11px] text-ink-400">
            <span className="font-medium text-ink-500 dark:text-ink-300">{meta.engine.extractor}</span>
            <span>·</span>
            <span>{meta.engine.embedding_dim}d</span>
            <span>·</span>
            <span>{meta.engine.metric}</span>
            <span>·</span>
            <span>{meta.engine.index_backend}</span>
            <span>·</span>
            {meta.engine.index_ready ? (
              <span className="text-sage-600 dark:text-sage-400">
                {meta.catalog.products} produits indexés
              </span>
            ) : (
              <span className="text-clay-600 dark:text-clay-400">index non prêt</span>
            )}
          </div>
        )}
      </Container>
    </div>
  );
}
