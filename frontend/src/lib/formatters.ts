/**
 * Fonctions de formatage réutilisables (prix, dates, octets, durées).
 * Toutes les locales par défaut sont `fr-FR`.
 */

const priceFormatters = new Map<string, Intl.NumberFormat>();

function getPriceFormatter(currency: string): Intl.NumberFormat {
  const key = currency || 'EUR';
  let formatter = priceFormatters.get(key);
  if (!formatter) {
    try {
      formatter = new Intl.NumberFormat('fr-FR', {
        style: 'currency',
        currency: key,
        maximumFractionDigits: 2,
      });
    } catch {
      // Devise inconnue : repli sur un format numérique générique.
      formatter = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 });
    }
    priceFormatters.set(key, formatter);
  }
  return formatter;
}

/** Formate un prix avec sa devise (repli EUR si devise absente). */
export function formatPrice(value: number | null | undefined, currency = 'EUR'): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  return getPriceFormatter(currency).format(value);
}

/** Formate un nombre entier avec séparateurs de milliers. */
export function formatNumber(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  return new Intl.NumberFormat('fr-FR').format(value);
}

/** Formate une note 0..5 en une décimale (ex. « 4,3 »). */
export function formatRating(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  return new Intl.NumberFormat('fr-FR', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(value);
}

/** Formate un pourcentage (valeur déjà en 0..100). */
export function formatPercent(value: number | null | undefined, digits = 0): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  return `${new Intl.NumberFormat('fr-FR', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value)} %`;
}

/** Formate une date ISO-8601 en date lisible française. */
export function formatDate(value: string | Date | null | undefined): string {
  const date = toDate(value);
  if (!date) return '—';
  return new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}

/** Formate une date ISO-8601 en date + heure. */
export function formatDateTime(value: string | Date | null | undefined): string {
  const date = toDate(value);
  if (!date) return '—';
  return new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

/** « il y a 3 jours », « hier », « à l'instant » … */
export function formatRelativeDate(value: string | Date | null | undefined): string {
  const date = toDate(value);
  if (!date) return '—';
  const diffMs = date.getTime() - Date.now();
  const diffSeconds = Math.round(diffMs / 1000);
  const abs = Math.abs(diffSeconds);

  const rtf = new Intl.RelativeTimeFormat('fr-FR', { numeric: 'auto' });
  if (abs < 60) return rtf.format(diffSeconds, 'second');
  const minutes = Math.round(diffSeconds / 60);
  if (Math.abs(minutes) < 60) return rtf.format(minutes, 'minute');
  const hours = Math.round(diffSeconds / 3600);
  if (Math.abs(hours) < 24) return rtf.format(hours, 'hour');
  const days = Math.round(diffSeconds / 86400);
  if (Math.abs(days) < 30) return rtf.format(days, 'day');
  const months = Math.round(diffSeconds / 2592000);
  if (Math.abs(months) < 12) return rtf.format(months, 'month');
  return rtf.format(Math.round(diffSeconds / 31536000), 'year');
}

/** Formate une taille en octets (ex. « 5,2 Mo »). */
export function formatBytes(bytes: number | null | undefined, decimals = 1): string {
  if (bytes === null || bytes === undefined || Number.isNaN(bytes)) return '—';
  if (bytes === 0) return '0 o';
  const units = ['o', 'Ko', 'Mo', 'Go', 'To'];
  const exponent = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / 1024 ** exponent;
  const formatted = new Intl.NumberFormat('fr-FR', {
    minimumFractionDigits: exponent === 0 ? 0 : decimals,
    maximumFractionDigits: exponent === 0 ? 0 : decimals,
  }).format(value);
  return `${formatted} ${units[exponent]}`;
}

/** Formate une durée en millisecondes (ex. « 143 ms », « 1,2 s »). */
export function formatDuration(ms: number | null | undefined): string {
  if (ms === null || ms === undefined || Number.isNaN(ms)) return '—';
  if (ms < 1000) return `${Math.round(ms)} ms`;
  return `${new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 }).format(ms / 1000)} s`;
}

/** Pluralisation simple : `pluralize(2, 'article')` → « 2 articles ». */
export function pluralize(count: number, singular: string, plural?: string): string {
  const word = count > 1 ? (plural ?? `${singular}s`) : singular;
  return `${formatNumber(count)} ${word}`;
}

/** Convertit une valeur en `Date` valide, ou `null`. */
function toDate(value: string | Date | null | undefined): Date | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}
