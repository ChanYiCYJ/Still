import { Pause, Play } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View } from 'react-native';
import { palette } from '../../constants/theme';
import type { BreathingPattern } from '../../store/useStillStore';
import { useReducedMotion } from '../../hooks/useReducedMotion';

const ringColor = 'rgba(101, 117, 97,';

type Props = {
  pattern: BreathingPattern;
  running: boolean;
  size: number;
  label: string;
  onToggle: () => void;
};

/**
 * The single focus of the expanded player: one green play/pause button inside
 * two soft rings that breathe with the rhythm chosen in Settings.
 */
export function BreathHalo({ pattern, running, size, label, onToggle }: Props) {
  const reducedMotion = useReducedMotion();
  const [breath] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (reducedMotion) {
      breath.setValue(0.5);
      return;
    }
    const inhale = Math.max(1, pattern.inhale) * 1000;
    const hold = Math.max(0, pattern.hold) * 1000;
    const exhale = Math.max(1, pattern.exhale) * 1000;
    breath.stopAnimation();

    if (!running) {
      Animated.timing(breath, {
        toValue: 0,
        duration: 700,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
      return;
    }

    const loop = Animated.loop(Animated.sequence([
      Animated.timing(breath, {
        toValue: 1,
        duration: inhale,
        easing: Easing.inOut(Easing.sin),
        useNativeDriver: true,
      }),
      ...(hold > 0 ? [Animated.delay(hold)] : []),
      Animated.timing(breath, {
        toValue: 0,
        duration: exhale,
        easing: Easing.inOut(Easing.sin),
        useNativeDriver: true,
      }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [breath, pattern.exhale, pattern.hold, pattern.inhale, reducedMotion, running]);

  const outerSize = Math.round(size * 0.96);
  const softSize = Math.round(size * 0.78);
  const innerSize = Math.round(size * 0.56);
  const buttonSize = Math.max(74, Math.min(94, Math.round(size * 0.27)));

  const softScale = breath.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1.06] });
  const softOpacity = breath.interpolate({ inputRange: [0, 1], outputRange: [0.62, 0.3] });
  const innerScale = breath.interpolate({ inputRange: [0, 1], outputRange: [0.97, 1.1] });
  const innerOpacity = breath.interpolate({ inputRange: [0, 1], outputRange: [0.5, 0.22] });

  return (
    <View style={[styles.wrapper, { width: size, height: size }]}>
      <View
        style={[styles.guide, {
          width: outerSize,
          height: outerSize,
          borderRadius: outerSize / 2,
          borderColor: `${ringColor}0.16)`,
        }]}
      />
      <Animated.View
        style={[styles.ring, {
          width: softSize,
          height: softSize,
          borderRadius: softSize / 2,
          borderColor: `${ringColor}0.9)`,
          opacity: softOpacity,
          transform: [{ scale: softScale }],
        }]}
      />
      <Animated.View
        style={[styles.ring, {
          width: innerSize,
          height: innerSize,
          borderRadius: innerSize / 2,
          borderColor: `${ringColor}0.7)`,
          opacity: innerOpacity,
          transform: [{ scale: innerScale }],
        }]}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={onToggle}
        style={({ pressed }) => [
          styles.button,
          {
            width: buttonSize,
            height: buttonSize,
            borderRadius: buttonSize / 2,
            opacity: pressed ? 0.86 : 1,
          },
        ]}
      >
        {running
          ? <Pause size={buttonSize * 0.32} color={palette.background} fill={palette.background} />
          : <Play size={buttonSize * 0.32} color={palette.background} fill={palette.background} style={styles.playIcon} />}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { alignItems: 'center', justifyContent: 'center', alignSelf: 'center' },
  guide: { position: 'absolute', borderWidth: 1 },
  ring: { position: 'absolute', borderWidth: 1 },
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palette.sageDeep,
  },
  playIcon: { marginLeft: 3 },
});
