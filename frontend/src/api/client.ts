import axios, {
  type AxiosInstance,
  type AxiosRequestConfig,
  type InternalAxiosRequestConfig,
} from 'axios';
import { API_BASE_URL } from '@/lib/constants';
import {
  clearTokens,
  emitForcedLogout,
  getAccessToken,
  getRefreshToken,
  setAccessToken,
} from '@/lib/tokenStore';
import type { RefreshResponse } from '@/types/api';

/** Instance axios partagée par tout le front-end. */
export const apiClient: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30_000,
  headers: { Accept: 'application/json' },
});

/* ------------------------------------------------------------------ */
/* Intercepteur de requête — injection du jeton Bearer                 */
/* ------------------------------------------------------------------ */

apiClient.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) {
    config.headers.set('Authorization', `Bearer ${token}`);
  }
  return config;
});

/* ------------------------------------------------------------------ */
/* Intercepteur de réponse — rafraîchissement automatique sur 401      */
/* ------------------------------------------------------------------ */

interface RetriableConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

/** Promesse de rafraîchissement partagée pour dédupliquer les 401 simultanés. */
let refreshPromise: Promise<string> | null = null;

function shouldAttemptRefresh(config: RetriableConfig | undefined, status: number | undefined): boolean {
  if (status !== 401 || !config || config._retry) return false;
  const url = config.url ?? '';
  return !url.includes('/admin/auth/login') && !url.includes('/admin/auth/refresh');
}

async function requestNewAccessToken(): Promise<string> {
  const refresh = getRefreshToken();
  if (!refresh) throw new Error('Aucun refresh_token disponible.');

  // Requête hors instance pour éviter la récursion d'intercepteurs.
  const { data } = await axios.post<RefreshResponse>(
    `${API_BASE_URL}/admin/auth/refresh`,
    { refresh_token: refresh },
    { headers: { 'Content-Type': 'application/json' }, timeout: 15_000 },
  );
  setAccessToken(data.access_token);
  return data.access_token;
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    if (!axios.isAxiosError(error)) {
      return Promise.reject(error);
    }
    const config = error.config as RetriableConfig | undefined;
    const status = error.response?.status;

    if (!shouldAttemptRefresh(config, status) || !config) {
      return Promise.reject(error);
    }

    config._retry = true;
    try {
      if (!refreshPromise) {
        refreshPromise = requestNewAccessToken().finally(() => {
          refreshPromise = null;
        });
      }
      const newToken = await refreshPromise;
      config.headers.set('Authorization', `Bearer ${newToken}`);
      return apiClient(config);
    } catch (refreshError) {
      // Le rafraîchissement a échoué : on déconnecte proprement.
      clearTokens();
      emitForcedLogout();
      return Promise.reject(refreshError);
    }
  },
);

/** Récupère le corps d'une réponse typée. */
export async function apiGet<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
  const { data } = await apiClient.get<T>(url, config);
  return data;
}

export async function apiPost<T>(
  url: string,
  body?: unknown,
  config?: AxiosRequestConfig,
): Promise<T> {
  const { data } = await apiClient.post<T>(url, body, config);
  return data;
}

export async function apiPut<T>(
  url: string,
  body?: unknown,
  config?: AxiosRequestConfig,
): Promise<T> {
  const { data } = await apiClient.put<T>(url, body, config);
  return data;
}

export async function apiDelete<T = void>(url: string, config?: AxiosRequestConfig): Promise<T> {
  const { data } = await apiClient.delete<T>(url, config);
  return data;
}

/** Construit une chaîne de requête, en répétant les clés en tableau (`?category=a&category=b`). */
export function buildQueryString(
  params: Record<string, string | number | boolean | null | undefined | string[]>,
): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === null || value === undefined || value === '') continue;
    if (Array.isArray(value)) {
      value.forEach((item) => search.append(key, String(item)));
    } else {
      search.append(key, String(value));
    }
  }
  const qs = search.toString();
  return qs ? `?${qs}` : '';
}
