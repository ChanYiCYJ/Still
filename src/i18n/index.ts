import { useCallback, useSyncExternalStore } from 'react';
import { AppState, Platform } from 'react-native';
import { useStillStore } from '../store/useStillStore';
import {
  detectSystemLanguage,
  formatClockTime,
  formatDuration,
  formatFullDateTitle,
  formatMinutes,
  formatMonthTitle,
  greetingKeyForHour,
  localeForLanguage,
  resolveLanguage,
  translate,
  weekdayLabels,
} from './core';
import type { Language, Translator } from './types';

let systemLanguage: Language = detectSystemLanguage();
const systemListeners = new Set<() => void>();
let listenersAttached = false;

function refreshSystemLanguage() {
  const next = detectSystemLanguage();
  if (next === systemLanguage) return;
  systemLanguage = next;
  systemListeners.forEach((listener) => listener());
}

function ensureSystemListeners() {
  if (listenersAttached) return;
  listenersAttached = true;

  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('languagechange', refreshSystemLanguage);
  }

  if (Platform.OS !== 'web') {
    AppState.addEventListener('change', (state) => {
      if (state === 'active') refreshSystemLanguage();
    });
  }
}

export function subscribeSystemLanguage(listener: () => void): () => void {
  ensureSystemListeners();
  systemListeners.add(listener);
  return () => {
    systemListeners.delete(listener);
  };
}

export function getSystemLanguage(): Language {
  return systemLanguage;
}

const getServerSystemLanguage = (): Language => 'en';

const subscribeToMount = () => () => {};
const getMounted = () => true;
const getServerMounted = () => false;

export function useTranslation() {
  const preference = useStillStore((state) => state.settings.language);
  const system = useSyncExternalStore(
    subscribeSystemLanguage,
    getSystemLanguage,
    getServerSystemLanguage,
  );
  const mounted = useSyncExternalStore(subscribeToMount, getMounted, getServerMounted);
  const language: Language = mounted ? resolveLanguage(preference ?? 'system', system) : 'en';

  const t = useCallback<Translator>(
    (key, params) => translate(language, key, params),
    [language],
  );

  return {
    t,
    language,
    locale: localeForLanguage(language),
    formatDuration: (seconds: number) => formatDuration(seconds, language),
    formatMinutes: (minutes: number) => formatMinutes(minutes, language),
    formatMonthTitle: (cursor: { year: number; month: number }) =>
      formatMonthTitle(cursor, language),
    formatFullDateTitle: (dayKey: string) => formatFullDateTitle(dayKey, language),
    formatClockTime: (timestamp: number) => formatClockTime(timestamp, language),
    weekdayLabels: () => weekdayLabels(language),
    greetingKeyForHour,
  };
}

/** Language currently in effect for non-React modules (imports, backups, notifications). */
export function getActiveLanguage(): Language {
  const preference = useStillStore.getState().settings.language ?? 'system';
  return resolveLanguage(preference, systemLanguage);
}

/** Translate outside React. Components should prefer useTranslation(). */
export const tNow: Translator = (key, params) => translate(getActiveLanguage(), key, params);

export {
  detectSystemLanguage,
  formatClockTime,
  formatDuration,
  formatFullDateTitle,
  formatMinutes,
  formatMonthTitle,
  greetingKeyForHour,
  localeForLanguage,
  matchLocale,
  normalizeLocale,
  resolveLanguage,
  translate,
  weekdayLabels,
} from './core';
export { categoryLabel, trackDescription, trackTitle } from './content';
export type { Language, LanguagePreference, TranslationParams, Translator } from './types';
