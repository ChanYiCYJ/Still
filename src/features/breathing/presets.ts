import type { BreathingPattern } from '../../store/useStillStore';

export type BreathingPresetId = 'natural' | 'gentle' | 'balanced';

export type BreathingPreset = {
  id: BreathingPresetId;
  nameKey: string;
  descriptionKey: string;
  pattern: BreathingPattern;
};

/**
 * One source of truth for the three breathing rhythms. The settings page and
 * the player both read from here, so a stored pattern always maps back to a
 * single preset instead of two drifting copies.
 */
export const breathingPresets: BreathingPreset[] = [
  {
    id: 'natural',
    nameKey: 'settings.presetNatural',
    descriptionKey: 'settings.presetNaturalDesc',
    pattern: { inhale: 7, hold: 0, exhale: 8 },
  },
  {
    id: 'gentle',
    nameKey: 'settings.presetGentle',
    descriptionKey: 'settings.presetGentleDesc',
    pattern: { inhale: 4, hold: 0, exhale: 6 },
  },
  {
    id: 'balanced',
    nameKey: 'settings.presetBalanced',
    descriptionKey: 'settings.presetBalancedDesc',
    pattern: { inhale: 4, hold: 0, exhale: 4 },
  },
];

export const naturalBreathing = breathingPresets[0].pattern;

/** The preset closest to a stored pattern, used to migrate older custom values. */
export function presetForPattern(pattern: BreathingPattern): BreathingPreset {
  let best = breathingPresets[0];
  let bestDistance = Number.POSITIVE_INFINITY;
  for (const preset of breathingPresets) {
    const distance =
      Math.abs(pattern.inhale - preset.pattern.inhale) +
      Math.abs(pattern.hold - preset.pattern.hold) +
      Math.abs(pattern.exhale - preset.pattern.exhale);
    if (distance < bestDistance) {
      best = preset;
      bestDistance = distance;
    }
  }
  return best;
}

/** Snaps any stored breathing values onto the fixed preset table. */
export function normalizeBreathing(pattern: BreathingPattern | undefined): BreathingPattern {
  return pattern ? presetForPattern(pattern).pattern : naturalBreathing;
}
