import { afterEach, describe, expect, it } from 'vitest';
import {
  EN_MESSAGES,
  LOCALE_STORAGE_KEY,
  ZH_MESSAGES,
  celsiusToFahrenheit,
  detectInitialLocale,
  formatTemp,
  formatTempRange,
  getDefaultTempUnit,
  getLocale,
  initLocale,
  normalizeLocale,
  onLocaleChange,
  pickLocaleText,
  setLocale,
  t,
  toggleLocale,
} from '../src/i18n';
import { formatCompactPlaySubline } from '../src/ui/PlayHudComponents';

afterEach(() => {
  setLocale('zh', { persist: false, notify: false });
});

describe('i18n foundation', () => {
  it('keeps EN_MESSAGES and ZH_MESSAGES keys 100% aligned with non-empty values', () => {
    const zhKeys = Object.keys(ZH_MESSAGES).sort();
    const enKeys = Object.keys(EN_MESSAGES).sort();
    expect(enKeys).toEqual(zhKeys);
    for (const k of zhKeys) {
      expect(ZH_MESSAGES[k as keyof typeof ZH_MESSAGES].trim().length).toBeGreaterThan(0);
      expect(EN_MESSAGES[k as keyof typeof EN_MESSAGES].trim().length).toBeGreaterThan(0);
    }
  });

  it('resolves locale priority: ?lang= > storage > navigator.language > default zh', () => {
    const mem = new Map<string, string>();
    const storage = {
      getItem: (k: string) => mem.get(k) ?? null,
      setItem: (k: string, v: string) => {
        mem.set(k, v);
      },
    };

    expect(normalizeLocale('en-US')).toBe('en');
    expect(normalizeLocale('zh-CN')).toBe('zh');
    expect(normalizeLocale('')).toBeNull();

    // Default in Node/headless without signals is zh
    expect(detectInitialLocale({ search: '', storage, navigatorLanguage: null })).toBe('zh');
    // US browser auto-detects en
    expect(detectInitialLocale({ search: '', storage, navigatorLanguage: 'en-US' })).toBe('en');
    // Non-Chinese browser (e.g. es-MX) defaults to en
    expect(detectInitialLocale({ search: '', storage, navigatorLanguage: 'es-MX' })).toBe('en');
    // Chinese browser stays zh
    expect(detectInitialLocale({ search: '', storage, navigatorLanguage: 'zh-Hans-CN' })).toBe('zh');

    // Stored preference beats navigator.language
    storage.setItem(LOCALE_STORAGE_KEY, 'zh');
    expect(detectInitialLocale({ search: '', storage, navigatorLanguage: 'en-US' })).toBe('zh');

    // Explicit ?lang= query param beats storage
    expect(detectInitialLocale({ search: '?lang=en', storage, navigatorLanguage: 'zh-CN' })).toBe('en');
  });

  it('supports setLocale, toggleLocale, persistence, listeners, t() interpolation, and pickLocaleText', () => {
    const mem = new Map<string, string>();
    const storage = {
      getItem: (k: string) => mem.get(k) ?? null,
      setItem: (k: string, v: string) => {
        mem.set(k, v);
      },
    };
    const seen: string[] = [];
    const unsub = onLocaleChange((loc) => seen.push(loc));

    initLocale({ search: '', storage, navigatorLanguage: 'zh-CN' });
    expect(getLocale()).toBe('zh');
    expect(t('comfort.ok', { score: 92 })).toBe('惬意 92');
    expect(pickLocaleText('中文', 'English')).toBe('中文');

    toggleLocale({ storage });
    expect(getLocale()).toBe('en');
    expect(mem.get(LOCALE_STORAGE_KEY)).toBe('en');
    expect(t('comfort.ok', { score: 92 })).toBe('Lush 92');
    expect(pickLocaleText('中文', 'English')).toBe('English');
    expect(seen).toEqual(['en']);

    unsub();
    toggleLocale({ storage });
    expect(getLocale()).toBe('zh');
    expect(seen).toEqual(['en']);
  });

  it('formats temperature in °C for zh and °F for en, including ranges and compact HUD subline', () => {
    expect(celsiusToFahrenheit(24)).toBeCloseTo(75.2, 2);
    expect(getDefaultTempUnit('zh')).toBe('C');
    expect(getDefaultTempUnit('en')).toBe('F');

    expect(formatTemp(24, { locale: 'zh' })).toBe('24°C');
    expect(formatTemp(24, { locale: 'en' })).toBe('75°F');
    expect(formatTemp(24.5, { locale: 'en', decimals: 1 })).toBe('76.1°F');
    expect(formatTempRange(20, 26, { locale: 'zh' })).toBe('20–26°C');
    expect(formatTempRange(20, 26, { locale: 'en' })).toBe('68–79°F');

    setLocale('zh', { persist: false, notify: false });
    expect(
      formatCompactPlaySubline({ simDay: 3, tempC: 24.4, clarityShort: '水清', humidityPct: 70.2 })
    ).toBe('第3天 · 24°C · 水清 · 湿70%');

    setLocale('en', { persist: false, notify: false });
    expect(
      formatCompactPlaySubline({ simDay: 3, tempC: 24.4, clarityShort: '水清', humidityPct: 70.2 })
    ).toBe('Day 3 · 76°F · Clear · 70%');
  });
});
