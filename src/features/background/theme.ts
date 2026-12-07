import type { AudioTrack } from '../audio/types';

export type BackgroundTheme = 'default' | 'rain' | 'ocean' | 'forest' | 'night' | 'wind' | 'piano' | 'ambient' | 'lake' | 'fire' | 'cafe' | 'train' | 'city';

function keywordTheme(text: string): BackgroundTheme | null {
  if (/\b(rain|rainfall|storm|thunder|thunderstorm)\b|雨|雷/.test(text)) return 'rain';
  if (/\b(river|stream|creek|brook)\b|溪|河|江/.test(text)) return 'lake';
  if (/\b(ocean|sea|waves?)\b|海/.test(text)) return 'ocean';
  if (/\b(forest|woods?|trees?)\b|森林|树林/.test(text)) return 'forest';
  if (/\b(night|nighttime|crickets?)\b|夜|虫鸣/.test(text)) return 'night';
  if (/\b(wind|breeze|leaves)\b|风|树叶/.test(text)) return 'wind';
  if (/\b(fireplace|fire|campfire|embers?)\b|壁炉|炉火|篝火/.test(text)) return 'fire';
  if (/\b(caf[eé]|coffee|bistro)\b|咖啡/.test(text)) return 'cafe';
  if (/\b(train|railway|rail|locomotive)\b|火车|列车|鐵路|铁路/.test(text)) return 'train';
  if (/\b(city|urban|traffic|street)\b|城市|街道|都市/.test(text)) return 'city';
  if (/\b(fan|air ?conditioner|aircon|hvac)\b|风扇|空調|空调/.test(text)) return 'wind';
  if (/\bnoise\b|噪/.test(text)) return 'ambient';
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
  if (track.category === 'Noise') return 'ambient';
  if (track.category === 'Ambience') return 'night';
  return 'ambient';
}
