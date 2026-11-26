import { STORAGE_KEYS } from './constants';

/**
 * Petit magasin de jetons *hors React* : il est lu par l'intercepteur axios
 * (qui vit en dehors de l'arbre de composants). Les jetons sont conservés en
 * mémoire (autorité) et persistés dans `localStorage` (reprise de session).
 */
let accessToken: string | null = null;
let refreshToken: string | null = null;
let hydrated = false;

type LogoutListener = () => void;
const logoutListeners = new Set<LogoutListener>();

function hydrate(): void {
  if (hydrated) return;
  hydrated = true;
  try {
    accessToken = localStorage.getItem(STORAGE_KEYS.accessToken);
    refreshToken = localStorage.getItem(STORAGE_KEYS.refreshToken);
  } catch {
    accessToken = null;
    refreshToken = null;
  }
}

export function getAccessToken(): string | null {
  hydrate();
  return accessToken;
}

export function getRefreshToken(): string | null {
  hydrate();
  return refreshToken;
}

export function setTokens(tokens: { accessToken: string; refreshToken?: string | null }): void {
  hydrated = true;
  accessToken = tokens.accessToken;
  if (tokens.refreshToken !== undefined) {
    refreshToken = tokens.refreshToken;
  }
  try {
    localStorage.setItem(STORAGE_KEYS.accessToken, accessToken);
    if (refreshToken) {
      localStorage.setItem(STORAGE_KEYS.refreshToken, refreshToken);
    }
  } catch {
    // stockage indisponible : la copie mémoire reste valable pour la session
  }
}

export function setAccessToken(token: string): void {
  setTokens({ accessToken: token });
}

export function clearTokens(): void {
  hydrated = true;
  accessToken = null;
  refreshToken = null;
  try {
    localStorage.removeItem(STORAGE_KEYS.accessToken);
    localStorage.removeItem(STORAGE_KEYS.refreshToken);
  } catch {
    // ignoré
  }
}

/** Enregistre un abonné notifié lors d'une déconnexion forcée (401 non récupérable). */
export function onForcedLogout(listener: LogoutListener): () => void {
  logoutListeners.add(listener);
  return () => logoutListeners.delete(listener);
}

export function emitForcedLogout(): void {
  logoutListeners.forEach((listener) => listener());
}
