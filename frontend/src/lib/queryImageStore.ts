import { STORAGE_KEYS } from './constants';

/**
 * Conserve l'image requête (data URL) entre la page d'accueil et la page
 * résultats, **sans la faire transiter par l'URL**.
 *
 * Stratégie : copie en mémoire (rapide, autorité de la session courante)
 * doublée d'une copie dans `sessionStorage` (survit à une navigation complète /
 * à un rafraîchissement de page, et disparaît à la fermeture de l'onglet).
 * L'image est préalablement réduite par `createThumbnailDataUrl` pour rester
 * sous le quota du `sessionStorage`.
 */
let memoryImage: string | null = null;
let loaded = false;

export function setQueryImage(dataUrl: string): void {
  memoryImage = dataUrl;
  loaded = true;
  try {
    sessionStorage.setItem(STORAGE_KEYS.queryImage, dataUrl);
  } catch {
    // Quota dépassé ou stockage indisponible : la copie mémoire suffit.
  }
}

export function getQueryImage(): string | null {
  if (memoryImage) return memoryImage;
  if (!loaded) {
    loaded = true;
    try {
      memoryImage = sessionStorage.getItem(STORAGE_KEYS.queryImage);
    } catch {
      memoryImage = null;
    }
  }
  return memoryImage;
}

export function clearQueryImage(): void {
  memoryImage = null;
  loaded = true;
  try {
    sessionStorage.removeItem(STORAGE_KEYS.queryImage);
  } catch {
    // ignoré
  }
}

export function hasQueryImage(): boolean {
  return getQueryImage() !== null;
}
