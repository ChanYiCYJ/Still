import { en, type Dictionary } from './en';
import { zhCN } from './zh-CN';
import { zhTW } from './zh-TW';
import type { Language, LanguagePreference, TranslationParams, Translator } from './types';

export type { Language, LanguagePreference, TranslationParams, Translator } from './types';

const dictionaries: Record<Language, Dictionary> = {
  en,
  'zh-CN': zhCN,
  'zh-TW': zhTW,
};

/**
 * Returns the supported language for a single locale tag, or null when the
 * tag is not one of the languages Still ships with.
 */
export function matchLocale(input?: string | null): Language | null {
  const raw = (input ?? '').trim().replace(/_/g, '-').toLowerCase();
  if (!raw) return null;

  if (raw.includes('hans')) return 'zh-CN';
  if (raw.includes('hant')) return 'zh-TW';

  if (raw === 'zh' || /^zh-(cn|sg|my)(-|$)/.test(raw)) return 'zh-CN';
  if (/^zh-(tw|hk|mo)(-|$)/.test(raw)) return 'zh-TW';
  if (/^zh(-|$)/.test(raw)) return 'zh-CN';
  if (/^en(-|$)/.test(raw)) return 'en';

  return null;
}

/** Normalizes a locale tag, falling back to English for unsupported languages. */
export function normalizeLocale(input?: string | null): Language {
  return matchLocale(input) ?? 'en';
}

export function resolveLanguage(preference: LanguagePreference, system: Language): Language {
  return preference === 'system' ? system : preference;
}

export function localeForLanguage(language: Language): string {
  return language;
}

function lookup(dictionary: Dictionary, key: string): unknown {
  let current: unknown = dictionary;
  for (const part of key.split('.')) {
    if (typeof current !== 'object' || current === null) return undefined;
    current = (current as Record<string, unknown>)[part];
  }
  return current;
}

function interpolate(value: string, params?: TranslationParams): string {
  if (!params) return value;
  return value.replace(/\{(\w+)\}/g, (match, name: string) => {
    const replacement = params[name];
    return replacement === undefined ? match : String(replacement);
  });
}

/**
 * Looks a translation up for a language, falling back to English when a key is
 * missing. An unknown key is returned unchanged so mistakes are visible.
 */
export function translate(language: Language, key: string, params?: TranslationParams): string {
  const primary = lookup(dictionaries[language], key);
  const value = typeof primary === 'string' ? primary : lookup(dictionaries.en, key);
  if (typeof value !== 'string') return key;
  return interpolate(value, params);
}

/** Translates with an explicit fallback instead of exposing a missing key. */
export function tOr(t: Translator, key: string, fallback: string, params?: TranslationParams): string {
  const value = t(key, params);
  return value === key ? fallback : value;
}

const navigatorLocales = (): string[] => {
  if (typeof navigator === 'undefined') return [];
  const candidates: string[] = [];
  const languages = navigator.languages;
  if (Array.isArray(languages)) candidates.push(...languages);
  if (typeof navigator.language === 'string') candidates.push(navigator.language);
  return candidates;
};

/**
 * Detects the device/browser language. The first supported locale in the
 * user's preference list wins; unsupported languages fall back to English.
 */
export function detectSystemLanguage(): Language {
  const candidates = navigatorLocales();
  try {
    candidates.push(new Intl.DateTimeFormat().resolvedOptions().locale);
  } catch {
    // Intl is available in every supported runtime; ignore exotic failures.
  }
  for (const candidate of candidates) {
    const match = matchLocale(candidate);
    if (match) return match;
  }
  return 'en';
}

export function weekdayLabels(language: Language): string[] {
  const days = dictionaries[language].calendar.weekdays;
  return [days.mon, days.tue, days.wed, days.thu, days.fri, days.sat, days.sun];
}

type MonthCursor = { year: number; month: number };

function intlDate(
  language: Language,
  options: Intl.DateTimeFormatOptions,
  date: Date,
  fallback: () => string,
): string {
  try {
    return new Intl.DateTimeFormat(localeForLanguage(language), options).format(date);
  } catch {
    return fallback();
  }
}

export function formatMonthTitle(cursor: MonthCursor, language: Language): string {
  const date = new Date(cursor.year, cursor.month, 1, 12);
  return intlDate(language, { month: 'long', year: 'numeric' }, date, () =>
    `${cursor.year}-${String(cursor.month + 1).padStart(2, '0')}`,
  );
}

export function parseDayKey(dayKey: string): Date {
  const [year, month, day] = dayKey.split('-').map(Number);
  return new Date(year, (month ?? 1) - 1, day ?? 1, 12);
}

export function formatFullDateTitle(dayKey: string, language: Language): string {
  const date = parseDayKey(dayKey);
  return intlDate(language, { month: 'long', day: 'numeric', year: 'numeric' }, date, () => dayKey);
}

export function formatClockTime(timestamp: number, language: Language): string {
  const date = new Date(timestamp);
  return intlDate(
    language,
    { hour: '2-digit', minute: '2-digit', hour12: false },
    date,
    () => `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`,
  );
}

/** Formats an elapsed duration with localized units. */
export function formatDuration(seconds: number, language: Language): string {
  const whole = Math.max(0, Math.floor(seconds));
  if (whole < 60) return translate(language, 'units.sec', { value: whole });

  const totalMinutes = Math.floor(whole / 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (hours === 0) return translate(language, 'units.min', { value: totalMinutes });
  if (minutes === 0) return translate(language, 'units.hr', { value: hours });
  return translate(language, 'units.hrMin', { hours, minutes });
}

/** Formats a planned session length (in minutes) with localized units. */
export function formatMinutes(minutes: number, language: Language): string {
  return formatDuration(minutes * 60, language);
}

export function greetingKeyForHour(hour: number): string {
  if (hour < 12) return 'home.greetingMorning';
  if (hour < 18) return 'home.greetingAfternoon';
  return 'home.greetingEvening';
}

export { dictionaries };
