import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Camera, CheckCircle2, ChevronRight, Search, Sparkles } from 'lucide-react';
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
import { clearSearchResult } from '@/lib/searchResultStore';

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
      clearSearchResult();
      const result = await run({
        file,
        q: queryText.trim() || undefined,
        top_k: topK,
      });
      navigate('/resultats', { state: { result } });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Erreur lors de la recherche.';
      toast({ variant: 'error', title: 'Échec de la recherche', description: message });
    }
  };

  return (
    <div className="min-h-screen bg-amazon-bg pb-16 dark:bg-ink-950">
      <Container size="md" className="pt-4">
        <nav aria-label="Fil d'Ariane" className="flex items-center gap-1 text-[12px] text-ink-500 dark:text-ink-400">
          <Link to="/" className="text-amazon-link hover:text-amazon-link-hover hover:underline">Accueil</Link>
          <ChevronRight className="h-3 w-3" aria-hidden="true" />
          <span className="text-ink-950 dark:text-ink-100">Recherche par image</span>
        </nav>

        <div className="mb-6 mt-5 flex items-start gap-4">
          <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-amazon-orange text-ink-950 shadow-sm">
            <Camera className="h-7 w-7" aria-hidden="true" />
          </span>
          <div>
            <p className="mb-1 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-amazon-link dark:text-amazon-search">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Recherche visuelle
            </p>
            <h1 className="text-[28px] font-bold leading-tight text-ink-950 dark:text-ink-50 sm:text-[32px]">
              Trouvez un article à partir d’une photo
            </h1>
            <p className="mt-2 max-w-2xl text-[14px] leading-relaxed text-ink-600 dark:text-ink-300">
              Importez l’image d’un produit : VisionCart compare ses caractéristiques visuelles
              à tout le catalogue et vous propose les articles les plus similaires.
            </p>
          </div>
        </div>

        <div className="overflow-hidden rounded-[8px] bg-white shadow-card dark:bg-panel">
          <div className="grid grid-cols-1 lg:grid-cols-[1.08fr_0.92fr]">
            <div className="border-b border-ink-200 p-5 dark:border-panel-border sm:p-7 lg:border-b-0 lg:border-r">
              <div className="mb-4 flex items-center gap-2">
                <span className="grid h-6 w-6 place-items-center rounded-full bg-amazon-navy text-[12px] font-bold text-white">1</span>
                <h2 className="text-[17px] font-bold text-ink-950 dark:text-ink-50">Choisissez votre image</h2>
              </div>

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
                    hint={`JPEG, PNG, WebP ou BMP · ${Math.round(maxBytes / 1024 / 1024)} Mo maximum`}
                  />
                  <div className="flex items-center gap-3 py-1">
                    <span className="h-px flex-1 bg-ink-200 dark:bg-panel-border" />
                    <span className="text-[11px] uppercase tracking-wide text-ink-400">ou</span>
                    <span className="h-px flex-1 bg-ink-200 dark:bg-panel-border" />
                  </div>
                  <div className="flex justify-center">
                    <CameraCapture
                      onCapture={(capturedFile) => setFile(capturedFile)}
                      label="Utiliser la caméra"
                      variant="secondary"
                      size="md"
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-col p-5 sm:p-7">
              <div className="mb-4 flex items-center gap-2">
                <span className="grid h-6 w-6 place-items-center rounded-full bg-amazon-navy text-[12px] font-bold text-white">2</span>
                <h2 className="text-[17px] font-bold text-ink-950 dark:text-ink-50">Affinez votre recherche</h2>
              </div>

              <div>
                <label htmlFor="query-text" className="mb-1.5 block text-[13px] font-bold text-ink-950 dark:text-ink-50">
                  Mots-clés <span className="font-normal text-ink-500 dark:text-ink-400">(optionnel)</span>
                </label>
                <Input
                  id="query-text"
                  type="text"
                  value={queryText}
                  onChange={(event) => setQueryText(event.target.value)}
                  placeholder="ex. casque bluetooth rouge"
                  className="h-10 rounded-[4px] text-[14px]"
                />
                <p className="mt-1.5 text-[11px] leading-relaxed text-ink-500 dark:text-ink-400">
                  Les mots-clés complètent la recherche visuelle pour préciser le type d’article.
                </p>
              </div>

              <div className="mt-6">
                <div className="mb-2 flex items-center justify-between">
                  <label htmlFor="top-k" className="text-[13px] font-bold text-ink-950 dark:text-ink-50">
                    Nombre de résultats
                  </label>
                  <span className="min-w-9 rounded-[4px] border border-ink-300 bg-surface-muted px-2 py-0.5 text-center text-[13px] font-bold text-ink-950 dark:border-panel-border dark:bg-panel-raised dark:text-ink-100">
                    {topK}
                  </span>
                </div>
                <input
                  id="top-k"
                  type="range"
                  min={1}
                  max={meta?.limits.max_top_k ?? 60}
                  step={1}
                  value={topK}
                  onChange={(event) => setTopK(Number(event.target.value))}
                  className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-ink-200 accent-amazon-orange dark:bg-ink-700"
                />
                <div className="mt-1 flex justify-between text-[11px] text-ink-500 dark:text-ink-400">
                  <span>1 résultat</span>
                  <span>{meta?.limits.max_top_k ?? 60} résultats</span>
                </div>
              </div>

              <div className="mt-auto pt-8">
                <Button
                  fullWidth
                  size="lg"
                  onClick={handleSearch}
                  isLoading={mutation.isPending}
                  disabled={!file || mutation.isPending}
                  leftIcon={<Search className="h-4 w-4" />}
                  className="h-11 rounded-full text-[14px]"
                >
                  {mutation.isPending ? 'Analyse en cours…' : 'Lancer la recherche'}
                </Button>
                <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-[11px] text-ink-500 dark:text-ink-400">
                  <CheckCircle2 className="h-3.5 w-3.5 text-amazon-green" aria-hidden="true" />
                  Recherche effectuée dans l’index vectoriel du catalogue.
                </p>
              </div>
            </div>
          </div>
        </div>

        {meta && (
          <div className="mt-5 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] text-ink-500 dark:text-ink-400">
            <span className="font-bold text-ink-700 dark:text-ink-200">{meta.engine.extractor}</span>
            <span aria-hidden="true">·</span>
            <span>{meta.engine.embedding_dim} dimensions</span>
            <span aria-hidden="true">·</span>
            <span>{meta.engine.metric}</span>
            <span aria-hidden="true">·</span>
            <span className={meta.engine.index_ready ? 'text-amazon-green' : 'text-amazon-red'}>
              {meta.engine.index_ready ? `${meta.catalog.products} produits indexés` : 'index non prêt'}
            </span>
          </div>
        )}
      </Container>
    </div>
  );
}
