import { useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import type { BreathingPattern } from '../../store/useStillStore';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useTranslation } from '../../i18n';
import type { BreathPhase } from './logic';

// A slow, unforced pace for "natural" breathing, where the guide never counts.
const naturalPattern: BreathingPattern = { inhale: 7, hold: 0, exhale: 8 };

const ease = (progress: number) => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, progress)));

export function BreathCircle({ pattern, running, color = '#DDE5D8', size = 270, guided = true, showLabels = true }: {
  pattern: BreathingPattern;
  running: boolean;
  color?: string;
  size?: number;
  guided?: boolean;
  showLabels?: boolean;
}) {
  const reducedMotion = useReducedMotion();
  const { t } = useTranslation();
  const [scale] = useState(() => new Animated.Value(0.72));
  const [phase, setPhase] = useState<BreathPhase>('inhale');
  const phaseRef = useRef<BreathPhase>('inhale');
  const elapsedRef = useRef(0);
  const unit = size / 270;
  const outerSize = Math.round(250 * unit);
  const innerSize = Math.round(188 * unit);
  const circleSize = Math.round(224 * unit);
  const coreSize = Math.round(140 * unit);
  const phaseSize = Math.max(11, Math.round(15 * unit));
  const rhythmSize = Math.max(8, Math.round(10 * unit));
  const rhythmGap = Math.max(4, Math.round(12 * unit));
  const activePattern = guided ? pattern : naturalPattern;
  const inhaleMs = Math.max(1, activePattern.inhale) * 1000;
  const holdMs = Math.max(0, activePattern.hold) * 1000;
  const exhaleMs = Math.max(1, activePattern.exhale) * 1000;
  const cycleMs = inhaleMs + holdMs + exhaleMs;
  const patternKey = `${guided}-${activePattern.inhale}-${activePattern.hold}-${activePattern.exhale}`;
  const patternKeyRef = useRef(patternKey);

  useEffect(() => {
    if (patternKeyRef.current !== patternKey) {
      patternKeyRef.current = patternKey;
      elapsedRef.current = 0;
    }
    if (reducedMotion) {
      scale.setValue(0.86);
      return;
    }
    if (!running) return;

    let frame = 0;
    let last: number | null = null;
    let cancelled = false;

    const step = (timestamp: number) => {
      if (cancelled) return;
      if (last === null) last = timestamp;
      // Clamp long gaps so returning to a backgrounded tab never jumps phases.
      const delta = Math.min(250, Math.max(0, timestamp - last));
      last = timestamp;
      elapsedRef.current = (elapsedRef.current + delta) % cycleMs;

      let nextPhase: BreathPhase;
      let nextScale: number;
      if (elapsedRef.current < inhaleMs) {
        nextPhase = 'inhale';
        nextScale = 0.72 + 0.28 * ease(elapsedRef.current / inhaleMs);
      } else if (elapsedRef.current < inhaleMs + holdMs) {
        nextPhase = 'hold';
        nextScale = 1;
      } else {
        nextPhase = 'exhale';
        nextScale = 1 - 0.28 * ease((elapsedRef.current - inhaleMs - holdMs) / exhaleMs);
      }

      scale.setValue(nextScale);
      if (phaseRef.current !== nextPhase) {
        phaseRef.current = nextPhase;
        setPhase(nextPhase);
      }
      frame = requestAnimationFrame(step);
    };

    frame = requestAnimationFrame(step);
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
    };
  }, [running, reducedMotion, scale, cycleMs, inhaleMs, holdMs, exhaleMs, patternKey]);

  const phaseKey: Record<BreathPhase, string> = {
    inhale: 'breath.breatheIn',
    hold: 'breath.beStill',
    exhale: 'breath.letGo',
  };
  const phaseLabel = !running
    ? t('breath.paused')
    : reducedMotion
      ? t('breath.breatheGently')
      : guided
        ? t(phaseKey[phase])
        : t('breath.breatheNaturally');
  const rhythmLabel = guided
    ? `${activePattern.inhale} · ${activePattern.hold} · ${activePattern.exhale}`
    : t('breath.yourOwnRhythm');

  return (
    <View
      style={[styles.wrapper, { width: size, height: size }]}
      accessibilityLabel={showLabels
        ? guided
          ? t('breath.a11yGuided', {
              phase: phaseLabel,
              inhale: activePattern.inhale,
              hold: activePattern.hold,
              exhale: activePattern.exhale,
            })
          : t('breath.a11yNatural', { phase: phaseLabel })
        : undefined}
      accessibilityElementsHidden={!showLabels}
      importantForAccessibility={showLabels ? 'auto' : 'no-hide-descendants'}
    >
      <View style={[styles.outerGuide, { width: outerSize, height: outerSize, borderRadius: outerSize / 2, borderColor: `${color}25` }]} />
      <View style={[styles.innerGuide, { width: innerSize, height: innerSize, borderRadius: innerSize / 2, borderColor: `${color}18` }]} />
      <Animated.View style={[styles.circle, { width: circleSize, height: circleSize, borderRadius: circleSize / 2, backgroundColor: `${color}16`, borderColor: `${color}70`, transform: [{ scale }] }]}>
        <View style={[styles.core, { width: coreSize, height: coreSize, borderRadius: coreSize / 2, backgroundColor: `${color}0C` }]} />
      </Animated.View>
      {showLabels ? (
        <View style={styles.labelWrap} pointerEvents="none">
          <Text style={[styles.phase, { color, fontSize: phaseSize }]}>{phaseLabel}</Text>
          <Text style={[styles.rhythm, { color: `${color}A0`, fontSize: rhythmSize, marginTop: rhythmGap }]}>{rhythmLabel}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { alignItems: 'center', justifyContent: 'center', alignSelf: 'center' },
  outerGuide: { position: 'absolute', borderWidth: 1 },
  innerGuide: { position: 'absolute', borderWidth: 1 },
  circle: { borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  core: {},
  labelWrap: { position: 'absolute', alignItems: 'center' },
  phase: { fontWeight: '400', letterSpacing: 0.7 },
  rhythm: { letterSpacing: 2 },
});
