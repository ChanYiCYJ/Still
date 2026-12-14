import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';
import { fonts } from '../../constants/theme';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useTheme } from '../../hooks/useTheme';
import { useTranslation } from '../../i18n';
import { monthlyGoalProgress, resolveMonthlyGoals, type MonthlyGoals } from './goals';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

const ringColors = {
  light: {
    minutes: '#7C9DB8',
    sessions: '#C79A72',
    days: '#7D9277',
  },
  dark: {
    minutes: '#8FB2CB',
    sessions: '#D5AE88',
    days: '#95AA8E',
  },
} as const;

export const monthlyRingColors = ringColors;

const TRACK_OPACITY = 0.2;

type Props = {
  totalSeconds: number;
  sessions: number;
  days: number;
  size: number;
  /** User-defined goals; missing or unusable values fall back to defaults. */
  goals?: Partial<MonthlyGoals>;
};

/**
 * Three concentric activity rings for the month. Each ring reads a real
 * monthly total and its own goal; the drawing animates once when the month
 * or the data changes, never in a loop.
 */
export function MonthlyRings({ totalSeconds, sessions, days, size, goals: goalOverrides }: Props) {
  const { colors, darkMode } = useTheme();
  const { t } = useTranslation();
  const reducedMotion = useReducedMotion();
  const goals = resolveMonthlyGoals(goalOverrides);
  const palette = ringColors[darkMode ? 'dark' : 'light'];

  const minutes = totalSeconds / 60;
  const minutesProgress = monthlyGoalProgress(minutes, goals.minutes);
  const sessionsProgress = monthlyGoalProgress(sessions, goals.sessions);
  const daysProgress = monthlyGoalProgress(days, goals.days);
  const completion = Math.round(((minutesProgress + sessionsProgress + daysProgress) / 3) * 100);

  const [minutesValue] = useState(() => new Animated.Value(0));
  const [sessionsValue] = useState(() => new Animated.Value(0));
  const [daysValue] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const values = [minutesValue, sessionsValue, daysValue];
    const targets = [minutesProgress, sessionsProgress, daysProgress];
    if (reducedMotion) {
      values.forEach((value, index) => value.setValue(targets[index]));
      return;
    }
    const animations = values.map((value, index) => Animated.timing(value, {
      toValue: targets[index],
      duration: 950,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }));
    const parallel = Animated.parallel(animations);
    parallel.start();
    return () => parallel.stop();
  }, [daysProgress, daysValue, minutesProgress, minutesValue, reducedMotion, sessionsProgress, sessionsValue]);

  const stroke = Math.max(6, Math.round(size * 0.062));
  const gap = Math.max(4, Math.round(stroke * 0.6));
  const outerRadius = size / 2 - stroke / 2 - 1;
  const middleRadius = outerRadius - stroke - gap;
  const innerRadius = middleRadius - stroke - gap;
  const center = size / 2;

  const ring = (radius: number, color: string, value: Animated.Value, progress: number) => {
    const circumference = 2 * Math.PI * radius;
    return (
      <>
        <Circle
          cx={center}
          cy={center}
          r={radius}
          stroke={color}
          strokeOpacity={TRACK_OPACITY}
          strokeWidth={stroke}
          fill="none"
        />
        <AnimatedCircle
          cx={center}
          cy={center}
          r={radius}
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={[circumference, circumference]}
          strokeDashoffset={value.interpolate({
            inputRange: [0, 1],
            outputRange: [circumference, 0],
          })}
          fill="none"
          opacity={progress > 0 ? 1 : 0}
        />
      </>
    );
  };

  const accessibilityLabel = [
    totalSeconds > 0 && totalSeconds < 60
      ? `${t('calendar.totalTime')} ${Math.round(totalSeconds)} ${t('calendar.secondsShort')}`
      : `${t('calendar.totalTime')} ${Math.round(minutes)} ${t('calendar.minutesShort')}`,
    `${t('calendar.sessionsLabel')} ${sessions} ${t('calendar.sessionsShort')}`,
    `${t('calendar.activeDaysLabel')} ${days} ${t('calendar.daysShort')}`,
  ].join(', ');

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
      style={{ width: size, height: size }}
    >
      <Svg width={size} height={size}>
        <G rotation="-90" origin={`${center}, ${center}`}>
          {ring(outerRadius, palette.minutes, minutesValue, minutesProgress)}
          {ring(middleRadius, palette.sessions, sessionsValue, sessionsProgress)}
          {ring(innerRadius, palette.days, daysValue, daysProgress)}
        </G>
      </Svg>
      <View pointerEvents="none" style={styles.center}>
        <Text style={[styles.centerValue, { color: colors.text, fontSize: Math.round(size * 0.115) }]}>
          {completion}%
        </Text>
        <Text numberOfLines={1} style={[styles.centerLabel, { color: colors.secondary }]}>
          {t('calendar.goalComplete')}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerValue: {
    fontFamily: fonts.semibold,
    letterSpacing: -0.4,
    fontVariant: ['tabular-nums'],
  },
  centerLabel: {
    marginTop: 1,
    fontFamily: fonts.medium,
    fontSize: 7.5,
    letterSpacing: 0.2,
  },
});
