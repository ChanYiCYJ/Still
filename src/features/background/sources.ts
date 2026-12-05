import type { AudioTrack } from '../audio/types';
import { backgroundThemeForText, backgroundThemeForTrack, type BackgroundTheme } from './theme';

export const backgroundSources: Record<BackgroundTheme, number> = {
  default: require('../../../assets/images/backgrounds/default.webp'),
  rain: require('../../../assets/images/backgrounds/rain.webp'),
  ocean: require('../../../assets/images/backgrounds/ocean.webp'),
  forest: require('../../../assets/images/backgrounds/forest.webp'),
  night: require('../../../assets/images/backgrounds/night.webp'),
  wind: require('../../../assets/images/backgrounds/wind.webp'),
  piano: require('../../../assets/images/backgrounds/piano.webp'),
  ambient: require('../../../assets/images/backgrounds/ambient.webp'),
  lake: require('../../../assets/images/backgrounds/lake.webp'),
};

export function backgroundSourceForTrack(track: AudioTrack | null) {
  return backgroundSources[backgroundThemeForTrack(track)];
}

export function backgroundSourceForText(text: string) {
  return backgroundSources[backgroundThemeForText(text) ?? 'default'];
}
