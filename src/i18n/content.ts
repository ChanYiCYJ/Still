import type { AudioCategory, AudioTrack } from '../features/audio/types';
import { tOr } from './core';
import type { Translator } from './types';

const categoryKeys: Record<AudioCategory, string> = {
  Calm: 'calm',
  Sleep: 'sleep',
  Focus: 'focus',
  Breathing: 'breathing',
  Nature: 'nature',
  Noise: 'noise',
  Ambience: 'ambience',
  'My Music': 'myMusic',
};

export function categoryLabel(category: AudioCategory, t: Translator): string {
  return tOr(t, `categories.${categoryKeys[category]}`, category);
}

export function trackTitle(track: Pick<AudioTrack, 'id' | 'title' | 'origin'>, t: Translator): string {
  if (track.origin !== 'builtin') return track.title;
  return tOr(t, `music.builtin.${track.id}.title`, track.title);
}

export function trackDescription(
  track: Pick<AudioTrack, 'id' | 'description' | 'origin'>,
  t: Translator,
): string {
  if (track.origin !== 'builtin') return track.description;
  return tOr(t, `music.builtin.${track.id}.description`, track.description);
}
