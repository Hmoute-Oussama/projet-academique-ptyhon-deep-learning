import axios from 'axios';
import type { ApiErrorBody, ApiErrorDetail } from '@/types/api';

/**
 * Erreur applicative unifiée. Toutes les erreurs (réseau, HTTP, validation)
 * sont converties en `ApiError` afin que l'UI n'ait qu'un seul type à gérer.
 */
export class ApiError extends Error {
  readonly code: string;
  readonly status: number | null;
  readonly details: ApiErrorDetail[] | null;
  readonly requestId: string | null;

  constructor(params: {
    code: string;
    message: string;
    status?: number | null;
    details?: ApiErrorDetail[] | null;
    requestId?: string | null;
  }) {
    super(params.message);
    this.name = 'ApiError';
    this.code = params.code;
    this.status = params.status ?? null;
    this.details = params.details ?? null;
    this.requestId = params.requestId ?? null;
  }
}

export function isApiError(value: unknown): value is ApiError {
  return value instanceof ApiError;
}

/** Messages français associés aux codes d'erreur du contrat (§4.2). */
export const ERROR_MESSAGES: Record<string, string> = {
  VALIDATION_ERROR: 'Certaines informations fournies sont invalides.',
  INVALID_IMAGE:
    "Le fichier fourni n'est pas une image valide ou son format n'est pas pris en charge.",
  NOT_FOUND: "La ressource demandée est introuvable.",
  CONFLICT: 'Un article avec ce SKU ou ce slug existe déjà.',
  PAYLOAD_TOO_LARGE: 'Le fichier est trop volumineux.',
  UNSUPPORTED_MEDIA_TYPE: "Ce type de fichier n'est pas accepté.",
  IMAGE_TOO_SMALL: "L'image est trop petite : ses dimensions minimales ne sont pas atteintes.",
  RATE_LIMITED: 'Trop de requêtes : veuillez patienter quelques instants.',
  UNAUTHORIZED: "La requête n'est pas autorisée.",
  FORBIDDEN: "Cette action n'est pas autorisée.",
  INDEX_UNAVAILABLE:
    "L'index de recherche n'est pas disponible. Veuillez réessayer dans un instant.",
  INTERNAL_ERROR: 'Une erreur interne est survenue côté serveur.',
  NETWORK_ERROR: 'Impossible de joindre le serveur. Vérifiez votre connexion.',
  UNKNOWN_ERROR: 'Une erreur inattendue est survenue.',
};

/** Message lisible pour une `ApiError` (message serveur prioritaire, sauf erreur interne). */
export function getErrorMessage(error: unknown): string {
  const apiError = toApiError(error);
  if (apiError.code === 'INTERNAL_ERROR') return ERROR_MESSAGES.INTERNAL_ERROR;
  return apiError.message || ERROR_MESSAGES[apiError.code] || ERROR_MESSAGES.UNKNOWN_ERROR;
}

/** Convertit n'importe quelle valeur levée en `ApiError`. */
export function toApiError(error: unknown): ApiError {
  if (isApiError(error)) return error;

  if (axios.isAxiosError(error)) {
    const status = error.response?.status ?? null;
    const body = error.response?.data as ApiErrorBody | undefined;
    const headerRequestId = error.response?.headers?.['x-request-id'];
    const requestId =
      body?.request_id ?? (typeof headerRequestId === 'string' ? headerRequestId : null);

    if (body && body.error && typeof body.error.code === 'string') {
      return new ApiError({
        code: body.error.code,
        message: body.error.message || ERROR_MESSAGES[body.error.code] || '',
        status,
        details: body.error.details ?? null,
        requestId,
      });
    }

    if (!error.response) {
      if (error.code === 'ECONNABORTED') {
        return new ApiError({
          code: 'NETWORK_ERROR',
          message: 'Le serveur met trop de temps à répondre.',
        });
      }
      return new ApiError({ code: 'NETWORK_ERROR', message: ERROR_MESSAGES.NETWORK_ERROR });
    }

    return new ApiError({
      code: 'UNKNOWN_ERROR',
      message: `Erreur serveur (${status ?? 'inconnue'}).`,
      status,
      requestId,
    });
  }

  if (error instanceof Error) {
    return new ApiError({ code: 'UNKNOWN_ERROR', message: error.message });
  }

  return new ApiError({ code: 'UNKNOWN_ERROR', message: ERROR_MESSAGES.UNKNOWN_ERROR });
}
