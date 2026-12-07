import type { AudioTrack } from '../audio/types';
import { backgroundThemeForTrack } from '../background/theme';

const subtitleKeys: Record<string, string> = {
  rain: 'player.subtitleRain',
  ocean: 'player.subtitleOcean',
  forest: 'player.subtitleForest',
  night: 'player.subtitleNight',
  wind: 'player.subtitleWind',
  fire: 'player.subtitleFire',
  piano: 'player.subtitlePiano',
  ambient: 'player.subtitleAmbient',
  lake: 'player.subtitleLake',
  cafe: 'player.subtitleCafe',
  train: 'player.subtitleTrain',
  city: 'player.subtitleCity',
  default: 'player.subtitleDefault',
};

export function subtitleKeyForTrack(track: AudioTrack | null) {
  return subtitleKeys[backgroundThemeForTrack(track)] ?? subtitleKeys.default;
}
