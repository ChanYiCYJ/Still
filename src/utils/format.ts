import { formatMinutes as localizedMinutes } from '../i18n/core';
import type { Language } from '../i18n/types';

export function formatTime(seconds: number) {
  if (!Number.isFinite(seconds) || seconds <= 0) return '0:00';
  const whole = Math.floor(seconds);
  const hours = Math.floor(whole / 3600);
  const minutes = Math.floor((whole % 3600) / 60);
  const remainder = whole % 60;
  return hours > 0
    ? `${hours}:${String(minutes).padStart(2, '0')}:${String(remainder).padStart(2, '0')}`
    : `${minutes}:${String(remainder).padStart(2, '0')}`;
}

export function formatMinutes(minutes: number, language: Language = 'en') {
  return localizedMinutes(minutes, language);
}

export function cleanFileTitle(name: string, fallback = 'Untitled audio') {
  return name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim() || fallback;
}
