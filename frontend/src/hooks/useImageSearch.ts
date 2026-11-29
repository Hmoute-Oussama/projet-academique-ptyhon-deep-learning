import { useCallback } from 'react';
import { useMutation, type UseMutationResult } from '@tanstack/react-query';
import { searchByImage, type ImageSearchParams } from '@/api/search';
import { ApiError, toApiError } from '@/api/errors';
import {
  createThumbnailDataUrl,
  fileToDataUrl,
  validateImageFile,
  type ImageValidationRules,
} from '@/lib/imageValidation';
import { setQueryImage } from '@/lib/queryImageStore';
import { clearSearchResult, setSearchResult } from '@/lib/searchResultStore';
import type { SearchResponse } from '@/types/api';

export interface ImageSearchInput {
  file: File;
  q?: string;
  top_k?: number;
  category?: string;
  min_score?: number;
  use_camera?: boolean;
}

export interface UseImageSearchResult {
  /** Valide, mémorise l'image requête puis exécute la recherche CBIR. */
  run: (input: ImageSearchInput) => Promise<SearchResponse>;
  mutation: UseMutationResult<SearchResponse, ApiError, ImageSearchInput>;
  reset: () => void;
}

/**
 * Encapsule une recherche par image :
 *  1. validation cliente (MIME, taille, dimensions) — les erreurs serveur
 *     restent propagées telles quelles ;
 *  2. mémorisation de l'image requête (miniature base64) pour la page résultats ;
 *  3. appel `POST /search/image` en multipart/form-data.
 */
export function useImageSearch(rules: ImageValidationRules = {}): UseImageSearchResult {
  const mutation = useMutation<SearchResponse, ApiError, ImageSearchInput>({
    mutationFn: async (input) => {
      const validation = await validateImageFile(input.file, rules);
      if (!validation.ok) {
        throw new ApiError({
          code: validation.code,
          message: validation.message,
          status: 400,
        });
      }

      // Mémorise l'image requête sans passer par l'URL.
      try {
        const thumbnail = await createThumbnailDataUrl(input.file);
        setQueryImage(thumbnail);
      } catch {
        try {
          setQueryImage(await fileToDataUrl(input.file));
        } catch {
          // La page résultats saura retomber sur un visuel de repli.
        }
      }

      const params: ImageSearchParams = {
        image: input.file,
        filename: input.file.name || 'query.jpg',
        q: input.q?.trim() || undefined,
        top_k: input.top_k,
        category: input.category || undefined,
        min_score: input.min_score,
        use_camera: input.use_camera,
      };
      const result = await searchByImage(params);
      setSearchResult(result);
      return result;
    },
  });

  const run = useCallback(
    async (input: ImageSearchInput) => {
      try {
        return await mutation.mutateAsync(input);
      } catch (error) {
        throw toApiError(error);
      }
    },
    [mutation],
  );

  const reset = useCallback(() => {
    clearSearchResult();
    mutation.reset();
  }, [mutation]);

  return { run, mutation, reset };
}
