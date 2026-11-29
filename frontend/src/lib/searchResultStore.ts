import { STORAGE_KEYS } from './constants';
import type { SearchResponse } from '@/types/api';

let memoryResult: SearchResponse | null = null;

function isSearchResponse(value: unknown): value is SearchResponse {
  if (!value || typeof value !== 'object') return false;
  const result = value as Partial<SearchResponse>;
  return (
    typeof result.took_ms === 'number' &&
    typeof result.candidates === 'number' &&
    typeof result.returned === 'number' &&
    Array.isArray(result.results) &&
    !!result.query &&
    !!result.engine
  );
}

export function setSearchResult(result: SearchResponse): void {
  memoryResult = result;
  try {
    sessionStorage.setItem(STORAGE_KEYS.searchResult, JSON.stringify(result));
  } catch {
    // La copie mémoire suffit si le stockage est indisponible.
  }
}

export function getSearchResult(): SearchResponse | null {
  if (memoryResult) return memoryResult;
  try {
    const stored = sessionStorage.getItem(STORAGE_KEYS.searchResult);
    const parsed: unknown = stored ? JSON.parse(stored) : null;
    memoryResult = isSearchResponse(parsed) ? parsed : null;
  } catch {
    memoryResult = null;
  }
  return memoryResult;
}

export function clearSearchResult(): void {
  memoryResult = null;
  try {
    sessionStorage.removeItem(STORAGE_KEYS.searchResult);
  } catch {
    // Stockage indisponible.
  }
}
