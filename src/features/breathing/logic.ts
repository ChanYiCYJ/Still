import type { BreathingPattern } from '../../store/useStillStore';

export type BreathPhase = 'inhale' | 'hold' | 'exhale';

export function breathingCycleSeconds(pattern: BreathingPattern) {
  return Math.max(1, pattern.inhale) + Math.max(0, pattern.hold) + Math.max(1, pattern.exhale);
}

export function getBreathingPhase(elapsedSeconds: number, pattern: BreathingPattern) {
  const inhale = Math.max(1, pattern.inhale);
  const hold = Math.max(0, pattern.hold);
  const exhale = Math.max(1, pattern.exhale);
  const cycle = breathingCycleSeconds(pattern);
  const elapsed = Math.max(0, elapsedSeconds) % cycle;
  let phase: BreathPhase = 'inhale';
  let phaseElapsed = elapsed;
  let phaseDuration = inhale;
  if (elapsed >= inhale && elapsed < inhale + hold) {
    phase = 'hold';
    phaseElapsed = elapsed - inhale;
    phaseDuration = hold;
  } else if (elapsed >= inhale + hold) {
    phase = 'exhale';
    phaseElapsed = elapsed - inhale - hold;
    phaseDuration = exhale;
  }
  return {
    phase,
    phaseDuration,
    phaseRemaining: Math.max(0, phaseDuration - phaseElapsed),
    cycle: Math.floor(Math.max(0, elapsedSeconds) / cycle) + 1,
  };
}
