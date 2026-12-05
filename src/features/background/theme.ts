import type { AudioTrack } from '../audio/types';

export type BackgroundTheme = 'default' | 'rain' | 'ocean' | 'forest' | 'night' | 'wind' | 'piano' | 'ambient' | 'lake';

function keywordTheme(text: string): BackgroundTheme | null {
  if (/\b(rain|rainfall|storm)\b|雨/.test(text)) return 'rain';
  if (/\b(ocean|sea|waves?)\b|海/.test(text)) return 'ocean';
  if (/\b(forest|woods?|trees?)\b|森林|树林/.test(text)) return 'forest';
  if (/\b(night|nighttime|crickets?)\b|夜|虫鸣/.test(text)) return 'night';
  if (/\b(wind|breeze|leaves)\b|风|树叶/.test(text)) return 'wind';
  if (/\b(lake|mountain|relaxation|deep relax)\b|湖|山/.test(text)) return 'lake';
  if (/\b(piano)\b|钢琴/.test(text)) return 'piano';
  if (/\b(ambient|meditation|calm)\b|氛围|冥想/.test(text)) return 'ambient';
  return null;
}

export function backgroundThemeForText(text: string): BackgroundTheme | null {
  return keywordTheme(text.toLowerCase());
}

export function backgroundThemeForTrack(track: AudioTrack | null): BackgroundTheme {
  if (!track) return 'default';

  const theme = backgroundThemeForText(`${track.id} ${track.title} ${track.fileName ?? ''}`);
  if (theme) return theme;

  if (track.category === 'Sleep') return 'night';
  if (track.category === 'Nature') return 'forest';
  return 'ambient';
}
