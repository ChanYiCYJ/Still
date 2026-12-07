import { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { fonts, radius, typography } from '../../constants/theme';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useTheme } from '../../hooks/useTheme';
import { useTranslation } from '../../i18n';
import type { BreathingPreset } from './presets';

const ease = (progress: number) => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, progress)));

/**
 * A quiet breathing preview: only the selected card animates, so the page
 * keeps one calm focus instead of three competing loops.
 */
export function BreathingPresetCard({ preset, selected, onPress }: { preset: BreathingPreset; selected: boolean; onPress: () => void }) {
  const { colors, darkMode } = useTheme();
  const { t } = useTranslation();
  const reducedMotion = useReducedMotion();
  const [scale] = useState(() => new Animated.Value(0.82));
  const patternKey = `${preset.pattern.inhale}-${preset.pattern.hold}-${preset.pattern.exhale}`;
  const keyRef = useRef(patternKey);

  useEffect(() => {
    if (!selected || reducedMotion) {
      keyRef.current = patternKey;
      scale.setValue(0.84);
      return;
    }

    const inhale = Math.max(1, preset.pattern.inhale) * 1000;
    const hold = Math.max(0, preset.pattern.hold) * 1000;
    const exhale = Math.max(1, preset.pattern.exhale) * 1000;
    const cycle = inhale + hold + exhale;
    let elapsed = 0;
    let last: number | null = null;
    let frame = 0;
    let cancelled = false;

    const step = (timestamp: number) => {
      if (cancelled) return;
      if (last === null) last = timestamp;
      const delta = Math.min(120, Math.max(0, timestamp - last));
      last = timestamp;
      elapsed = (elapsed + delta) % cycle;

      let next: number;
      if (elapsed < inhale) next = 0.72 + 0.28 * ease(elapsed / inhale);
      else if (elapsed < inhale + hold) next = 1;
      else next = 1 - 0.28 * ease((elapsed - inhale - hold) / exhale);

      scale.setValue(next);
      frame = requestAnimationFrame(step);
    };

    frame = requestAnimationFrame(step);
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
    };
  }, [patternKey, preset.pattern.exhale, preset.pattern.hold, preset.pattern.inhale, reducedMotion, scale, selected]);

  const name = t(preset.nameKey);
  const description = t(preset.descriptionKey);

  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={`${name}. ${description}`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: selected ? colors.softGreen : colors.surface,
          borderColor: selected ? (darkMode ? colors.accent : colors.accentDark) : 'transparent',
          opacity: pressed ? 0.86 : 1,
        },
      ]}
    >
      <View style={styles.visual}>
        <View
          style={[
            styles.ring,
            { borderColor: selected ? (darkMode ? `${colors.accent}66` : 'rgba(101,117,97,0.34)') : colors.border },
          ]}
        />
        <Animated.View
          style={[
            styles.core,
            {
              backgroundColor: selected ? (darkMode ? `${colors.accent}33` : 'rgba(101,117,97,0.18)') : colors.surfaceStrong,
              borderColor: selected ? (darkMode ? `${colors.accent}88` : 'rgba(101,117,97,0.42)') : 'transparent',
              transform: [{ scale }],
            },
          ]}
        />
        <View
          style={[
            styles.halo,
            { borderColor: selected ? (darkMode ? `${colors.accent}3D` : 'rgba(101,117,97,0.22)') : 'transparent' },
          ]}
        />
      </View>
      <Text numberOfLines={1} style={[styles.name, { color: selected ? colors.forest : colors.text }]}>{name}</Text>
      <Text numberOfLines={2} style={[styles.description, { color: colors.secondary }]}>{description}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 8,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
  },
  visual: { width: 64, height: 64, alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  ring: { position: 'absolute', width: 58, height: 58, borderRadius: 29, borderWidth: StyleSheet.hairlineWidth },
  halo: { position: 'absolute', width: 64, height: 64, borderRadius: 32, borderWidth: StyleSheet.hairlineWidth },
  core: { width: 44, height: 44, borderRadius: 22, borderWidth: StyleSheet.hairlineWidth },
  name: { ...typography.label, fontSize: 12.5, textAlign: 'center' },
  description: { ...typography.caption, fontFamily: fonts.regular, fontSize: 10, lineHeight: 14, textAlign: 'center', marginTop: 4 },
});
