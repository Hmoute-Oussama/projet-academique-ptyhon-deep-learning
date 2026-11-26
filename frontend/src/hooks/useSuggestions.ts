import { useCallback, useState } from 'react';
import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { getSuggestions } from '@/api/products';
import type { SuggestionsResponse } from '@/types/api';

export const suggestionKeys = {
  list: (nonce: number, limit: number) => ['suggestions', nonce, limit] as const,
};

export interface UseSuggestionsResult {
  query: UseQueryResult<SuggestionsResponse>;
  /** Invalide le cache et relance un tirage aléatoire. */
  refresh: () => void;
}

/**
 * GET /products/suggestions — tirage aléatoire côté serveur.
 * Un `nonce` incrémental force un nouveau tirage à chaque « Proposer d'autres articles ».
 */
export function useSuggestions(limit = 12, excludeCategory?: string): UseSuggestionsResult {
  const [nonce, setNonce] = useState(0);

  const query = useQuery({
    queryKey: [...suggestionKeys.list(nonce, limit), excludeCategory ?? null],
    queryFn: () => getSuggestions(limit, excludeCategory),
    staleTime: 0,
    refetchOnWindowFocus: false,
  });

  const refresh = useCallback(() => setNonce((value) => value + 1), []);

  return { query, refresh };
}
