import {
  ALLOWED_MIMES_FALLBACK,
  UPLOAD_MAX_BYTES_FALLBACK,
  UPLOAD_MIN_DIMENSION_FALLBACK,
} from './constants';

/** Résultat d'une validation d'image côté client. */
export interface ImageValidationSuccess {
  ok: true;
  width: number;
  height: number;
}

export interface ImageValidationFailure {
  ok: false;
  code: 'INVALID_MIME' | 'TOO_LARGE' | 'TOO_SMALL' | 'CORRUPT';
  message: string;
}

export type ImageValidationResult = ImageValidationSuccess | ImageValidationFailure;

export interface ImageValidationRules {
  allowedMimes?: readonly string[];
  maxBytes?: number;
  minDimension?: number;
}

/**
 * Valide une image côté client **avant** toute requête réseau :
 * type MIME en liste blanche, taille, dimensions et intégrité (décodage).
 * Les erreurs de validation serveur restent gérées séparément.
 */
export async function validateImageFile(
  file: File,
  rules: ImageValidationRules = {},
): Promise<ImageValidationResult> {
  const allowedMimes = rules.allowedMimes ?? ALLOWED_MIMES_FALLBACK;
  const maxBytes = rules.maxBytes ?? UPLOAD_MAX_BYTES_FALLBACK;
  const minDimension = rules.minDimension ?? UPLOAD_MIN_DIMENSION_FALLBACK;

  if (!allowedMimes.includes(file.type)) {
    return {
      ok: false,
      code: 'INVALID_MIME',
      message: `Format non pris en charge (${file.type || 'inconnu'}). Formats acceptés : ${allowedMimes
        .map((m) => m.replace('image/', '').toUpperCase())
        .join(', ')}.`,
    };
  }

  if (file.size > maxBytes) {
    return {
      ok: false,
      code: 'TOO_LARGE',
      message: `L'image dépasse la taille maximale autorisée (${Math.round(
        maxBytes / (1024 * 1024),
      )} Mo).`,
    };
  }

  const dimensions = await readImageDimensions(file);
  if (!dimensions) {
    return {
      ok: false,
      code: 'CORRUPT',
      message: "Le fichier n'a pas pu être décodé : il est peut-être corrompu.",
    };
  }

  if (dimensions.width < minDimension || dimensions.height < minDimension) {
    return {
      ok: false,
      code: 'TOO_SMALL',
      message: `L'image est trop petite (${dimensions.width}×${dimensions.height} px). Minimum requis : ${minDimension} px de côté.`,
    };
  }

  return { ok: true, width: dimensions.width, height: dimensions.height };
}

/** Lit les dimensions d'un fichier image via `createImageBitmap` (avec repli `<img>`). */
export async function readImageDimensions(
  file: File,
): Promise<{ width: number; height: number } | null> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file);
      const result = { width: bitmap.width, height: bitmap.height };
      bitmap.close?.();
      return result;
    } catch {
      // On tente le repli ci-dessous.
    }
  }
  return readImageDimensionsWithElement(file);
}

function readImageDimensionsWithElement(
  file: File,
): Promise<{ width: number; height: number } | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const result = { width: img.naturalWidth, height: img.naturalHeight };
      URL.revokeObjectURL(url);
      resolve(result);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(null);
    };
    img.src = url;
  });
}

/** Convertit un `File` en data URL base64. */
export function fileToDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error('Lecture du fichier impossible.'));
    reader.readAsDataURL(file);
  });
}

/**
 * Crée une version réduite (data URL) d'une image pour la conserver en
 * `sessionStorage` (quota limité) sans dégrader la qualité de la requête réseau.
 */
export async function createThumbnailDataUrl(
  source: Blob,
  maxDimension = 512,
  quality = 0.82,
): Promise<string> {
  const bitmap = await loadBitmap(source);
  const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return fileToDataUrl(source);
  ctx.drawImage(bitmap as CanvasImageSource, 0, 0, width, height);
  bitmap.close?.();
  return canvas.toDataURL('image/jpeg', quality);
}

async function loadBitmap(source: Blob): Promise<ImageBitmap> {
  return createImageBitmap(source);
}
