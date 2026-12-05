import assert from 'node:assert/strict';
import test from 'node:test';
import { breathingCycleSeconds, getBreathingPhase } from './logic';

const pattern = { inhale: 4, hold: 2, exhale: 6 };

test('breathing rhythm identifies inhale, optional hold and exhale', () => {
  assert.equal(breathingCycleSeconds(pattern), 12);
  assert.equal(getBreathingPhase(2, pattern).phase, 'inhale');
  assert.equal(getBreathingPhase(5, pattern).phase, 'hold');
  assert.equal(getBreathingPhase(9, pattern).phase, 'exhale');
  assert.equal(getBreathingPhase(12, pattern).phase, 'inhale');
});

test('zero hold moves directly to exhale and cycles are counted', () => {
  const withoutHold = { inhale: 4, hold: 0, exhale: 6 };
  assert.equal(getBreathingPhase(4, withoutHold).phase, 'exhale');
  assert.equal(getBreathingPhase(23, pattern).cycle, 2);
});
