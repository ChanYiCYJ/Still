import type { AudioTrack } from '../audio/types';
import { backgroundThemeForTrack, type BackgroundTheme } from './theme';

/**
 * Cover art for the Home preview cards. Deliberately separate from the
 * full-bleed player scenes in `backgroundSources`: these are graded as one
 * set of quiet, low-saturation nature photographs so both Home rows read
 * like pages from the same album.
 */
export const coverSources: Record<BackgroundTheme, number> = {
  default: require('../../../assets/images/covers/default.webp'),
  rain: require('../../../assets/images/covers/rain.webp'),
  ocean: require('../../../assets/images/covers/ocean.webp'),
  forest: require('../../../assets/images/covers/forest.webp'),
  night: require('../../../assets/images/covers/night.webp'),
  wind: require('../../../assets/images/covers/wind.webp'),
  piano: require('../../../assets/images/covers/piano.webp'),
  ambient: require('../../../assets/images/covers/ambient.webp'),
  lake: require('../../../assets/images/covers/lake.webp'),
  fire: require('../../../assets/images/covers/fire.webp'),
  cafe: require('../../../assets/images/covers/cafe.webp'),
  train: require('../../../assets/images/covers/train.webp'),
  city: require('../../../assets/images/covers/city.webp'),
};

export function coverSourceForTrack(track: AudioTrack | null) {
  return coverSources[backgroundThemeForTrack(track)];
}
