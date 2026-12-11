import { EN_MESSAGES } from './en';
import { ZH_MESSAGES, type I18nKey } from './zh';

export type Locale = 'zh' | 'en';
export type TempUnit = 'C' | 'F';
export type { I18nKey };

export const LOCALE_STORAGE_KEY = 'micro_rainforest_locale_v1';

export interface LocaleStorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface DetectLocaleOptions {
  search?: string | null;
  storage?: LocaleStorageLike | null;
  navigatorLanguage?: string | null;
}

const MESSAGES: Record<Locale, Record<I18nKey, string>> = {
  zh: ZH_MESSAGES,
  en: EN_MESSAGES,
};

let currentLocale: Locale = 'zh';
const listeners = new Set<(locale: Locale) => void>();

export function normalizeLocale(raw: string | null | undefined): Locale | null {
  if (!raw || typeof raw !== 'string') return null;
  const cleaned = raw.trim().toLowerCase();
  if (!cleaned) return null;
  if (cleaned === 'zh' || cleaned.startsWith('zh-') || cleaned.startsWith('zh_')) return 'zh';
  if (cleaned === 'en' || cleaned.startsWith('en-') || cleaned.startsWith('en_')) return 'en';
  return null;
}

function parseLangParam(search: string | null | undefined): Locale | null {
  if (!search || typeof search !== 'string') return null;
  const raw = search.startsWith('?') ? search.slice(1) : search;
  const parts = raw.split('&');
  for (let i = 0; i < parts.length; i++) {
    const eq = parts[i].indexOf('=');
    if (eq === -1) continue;
    const key = parts[i].slice(0, eq).trim().toLowerCase();
    if (key === 'lang' || key === 'locale') {
      const val = decodeURIComponent(parts[i].slice(eq + 1));
      const norm = normalizeLocale(val);
      if (norm) return norm;
    }
  }
  return null;
}

function getDefaultBrowserStorage(): LocaleStorageLike | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage ?? null;
  } catch {
    return null;
  }
}

export function detectInitialLocale(options?: DetectLocaleOptions): Locale {
  const search =
    options && options.search !== undefined
      ? options.search
      : typeof window !== 'undefined' && window.location
        ? window.location.search
        : null;
  const fromQuery = parseLangParam(search);
  if (fromQuery) return fromQuery;

  const storage = options && options.storage !== undefined ? options.storage : getDefaultBrowserStorage();
  if (storage) {
    try {
      const fromStore = normalizeLocale(storage.getItem(LOCALE_STORAGE_KEY));
      if (fromStore) return fromStore;
    } catch {
      // ignore storage errors
    }
  }

  const navLang =
    options && options.navigatorLanguage !== undefined
      ? options.navigatorLanguage
      : typeof navigator !== 'undefined'
        ? navigator.language
        : null;
  if (navLang && typeof navLang === 'string' && navLang.trim().length > 0) {
    const norm = normalizeLocale(navLang);
    if (norm) return norm;
    // Non-Chinese browser locales default to English for international audiences
    return 'en';
  }

  return 'zh';
}

function syncDocumentLocale(locale: Locale): void {
  if (typeof document === 'undefined') return;
  if (document.documentElement) {
    document.documentElement.lang = locale === 'en' ? 'en' : 'zh-CN';
  }
  document.title = MESSAGES[locale]['app.title'];
}

export function getLocale(): Locale {
  return currentLocale;
}

export function setLocale(
  next: Locale,
  options?: { persist?: boolean; storage?: LocaleStorageLike | null; notify?: boolean }
): Locale {
  const safe: Locale = next === 'en' ? 'en' : 'zh';
  const changed = safe !== currentLocale;
  currentLocale = safe;

  if (options?.persist !== false) {
    const storage = options && options.storage !== undefined ? options.storage : getDefaultBrowserStorage();
    if (storage) {
      try {
        storage.setItem(LOCALE_STORAGE_KEY, safe);
      } catch {
        // ignore storage errors
      }
    }
  }

  syncDocumentLocale(safe);

  if (changed && options?.notify !== false) {
    listeners.forEach((fn) => fn(safe));
  }
  return safe;
}

export function initLocale(options?: DetectLocaleOptions): Locale {
  const detected = detectInitialLocale(options);
  return setLocale(detected, { persist: false, notify: false });
}

export function toggleLocale(options?: { storage?: LocaleStorageLike | null }): Locale {
  return setLocale(currentLocale === 'zh' ? 'en' : 'zh', {
    persist: true,
    storage: options?.storage,
    notify: true,
  });
}

export function onLocaleChange(listener: (locale: Locale) => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function t(
  key: I18nKey,
  vars?: Record<string, string | number>,
  locale: Locale = currentLocale
): string {
  const dict = MESSAGES[locale] ?? ZH_MESSAGES;
  let text = dict[key] ?? ZH_MESSAGES[key] ?? key;
  if (vars) {
    for (const k of Object.keys(vars)) {
      text = text.split(`{${k}}`).join(String(vars[k]));
    }
  }
  return text;
}

export function pickLocaleText(zh: string, en: string, locale: Locale = currentLocale): string {
  return locale === 'en' ? en : zh;
}

export function getDefaultTempUnit(locale: Locale = currentLocale): TempUnit {
  return locale === 'en' ? 'F' : 'C';
}

export function celsiusToFahrenheit(tempC: number): number {
  return (tempC * 9) / 5 + 32;
}

export function formatTemp(
  tempC: number,
  options?: { locale?: Locale; decimals?: number; unit?: TempUnit }
): string {
  const locale = options?.locale ?? currentLocale;
  const unit = options?.unit ?? getDefaultTempUnit(locale);
  const decimals = options?.decimals ?? 0;
  const raw = unit === 'F' ? celsiusToFahrenheit(tempC) : tempC;
  const numStr = decimals > 0 ? raw.toFixed(decimals) : String(Math.round(raw));
  return `${numStr}°${unit}`;
}

export function formatTempRange(
  minC: number,
  maxC: number,
  options?: { locale?: Locale; unit?: TempUnit }
): string {
  const locale = options?.locale ?? currentLocale;
  const unit = options?.unit ?? getDefaultTempUnit(locale);
  const lo = Math.round(unit === 'F' ? celsiusToFahrenheit(minC) : minC);
  const hi = Math.round(unit === 'F' ? celsiusToFahrenheit(maxC) : maxC);
  return `${lo}–${hi}°${unit}`;
}

export { ZH_MESSAGES, EN_MESSAGES };
