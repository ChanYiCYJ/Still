import assert from 'node:assert/strict';
import test from 'node:test';
import type { AudioTrack } from '../audio/types';
import { backgroundThemeForTrack, type BackgroundTheme } from './theme';

function track(id: string, title = id, category: AudioTrack['category'] = 'Nature'): AudioTrack {
  return {
    id,
    title,
    description: '',
    category,
    origin: id.startsWith('builtin-') ? 'builtin' : 'local',
    duration: 60,
    addedAt: 0,
  };
}

test('maps every built-in soundscape to its natural background', () => {
  const expected: Record<string, BackgroundTheme> = {
    'builtin-rain': 'rain',
    'builtin-ocean': 'ocean',
    'builtin-forest': 'forest',
    'builtin-night': 'night',
    'builtin-wind': 'wind',
    'builtin-piano': 'piano',
    'builtin-ambient': 'ambient',
    'builtin-relaxation': 'lake',
  };
  Object.entries(expected).forEach(([id, theme]) => assert.equal(backgroundThemeForTrack(track(id)), theme));
});

test('uses the quiet default without a track and supports imported sound names', () => {
  assert.equal(backgroundThemeForTrack(null), 'default');
  assert.equal(backgroundThemeForTrack(track('local-1', 'Evening rain', 'My Music')), 'rain');
  assert.equal(backgroundThemeForTrack(track('local-2', '海边微风', 'My Music')), 'ocean');
  assert.equal(backgroundThemeForTrack(track('local-3', 'Forest birds', 'My Music')), 'forest');
  assert.equal(backgroundThemeForTrack(track('local-4', 'Quiet piano', 'My Music')), 'piano');
  assert.equal(backgroundThemeForTrack(track('local-5', 'Mountain lake', 'My Music')), 'lake');
});

test('uses broad categories and a soft ambient fallback without overriding keywords', () => {
  assert.equal(backgroundThemeForTrack(track('local-sleep', 'Deep rest', 'Sleep')), 'night');
  assert.equal(backgroundThemeForTrack(track('local-nature', 'Open air', 'Nature')), 'forest');
  assert.equal(backgroundThemeForTrack(track('local-other', 'My recording', 'My Music')), 'ambient');
  assert.equal(backgroundThemeForTrack(track('local-night-rain', 'Night rain', 'Sleep')), 'rain');
});
