import assert from 'node:assert/strict';
import test from 'node:test';
import { breathingPresets, naturalBreathing, normalizeBreathing, presetForPattern } from './presets';

test('three fixed breathing presets with distinct patterns', () => {
  assert.deepEqual(breathingPresets.map((preset) => preset.id), ['natural', 'gentle', 'balanced']);
  const cycles = new Set(breathingPresets.map((preset) => `${preset.pattern.inhale}-${preset.pattern.hold}-${preset.pattern.exhale}`));
  assert.equal(cycles.size, 3);
});

test('stored patterns map back to their preset', () => {
  breathingPresets.forEach((preset) => {
    assert.equal(presetForPattern(preset.pattern).id, preset.id);
  });
});

test('legacy custom patterns snap to the closest preset', () => {
  // The old default 4-2-6 sits closest to Gentle (4-0-6).
  assert.equal(presetForPattern({ inhale: 4, hold: 2, exhale: 6 }).id, 'gentle');
  assert.equal(presetForPattern({ inhale: 6, hold: 2, exhale: 11 }).id, 'natural');
});

test('missing or unknown patterns fall back to natural breathing', () => {
  assert.deepEqual(normalizeBreathing(undefined), naturalBreathing);
  assert.deepEqual(normalizeBreathing({ inhale: 4, hold: 0, exhale: 4 }), { inhale: 4, hold: 0, exhale: 4 });
});
