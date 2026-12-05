import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { radius, typography } from '../../constants/theme';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useTheme } from '../../hooks/useTheme';
import { useTranslation } from '../../i18n';
import { buildMonthGrid, fullDateTitle, type MonthCursor } from './logic';
import type { MeditationRecord } from './types';

const selectionEasing = Easing.bezier(0.22, 1, 0.36, 1);

type Props = {
  month: MonthCursor;
  selectedDay: string;
  todayKey: string;
  records: MeditationRecord[];
  onSelect: (dayKey: string) => void;
};

export function CalendarMonth({ month, selectedDay, todayKey, records, onSelect }: Props) {
  const { colors } = useTheme();
  const { weekdayLabels } = useTranslation();
  const reducedMotion = useReducedMotion();
  const cells = useMemo(() => buildMonthGrid(month), [month]);
  const weekdays = weekdayLabels();
  const dailySeconds = useMemo(() => {
    const totals = new Map<string, number>();
    records.forEach((record) => totals.set(record.dayKey, (totals.get(record.dayKey) ?? 0) + record.durationSeconds));
    return totals;
  }, [records]);

  return (
    <View>
      <View style={styles.weekdays}>
        {weekdays.map((label) => (
          <Text key={label} style={[styles.weekday, { color: colors.secondary }]}>{label}</Text>
        ))}
      </View>
      <View style={styles.grid}>
        {cells.map((cell, index) => {
          if (!cell) return <View key={`empty-${index}`} style={styles.cell} />;
          return (
            <CalendarDayCell
              key={cell.key}
              day={cell.day}
              dayKey={cell.key}
              seconds={dailySeconds.get(cell.key) ?? 0}
              selected={selectedDay === cell.key}
              today={todayKey === cell.key}
              reducedMotion={reducedMotion}
              onSelect={onSelect}
            />
          );
        })}
      </View>
    </View>
  );
}

type DayCellProps = {
  day: number;
  dayKey: string;
  seconds: number;
  selected: boolean;
  today: boolean;
  reducedMotion: boolean;
  onSelect: (dayKey: string) => void;
};

function CalendarDayCell({ day, dayKey, seconds, selected, today, reducedMotion, onSelect }: DayCellProps) {
  const { colors, darkMode } = useTheme();
  const { t, language } = useTranslation();
  const [selection] = useState(() => new Animated.Value(selected ? 1 : 0));
  const previousSelected = useRef(selected);
  const dateLabel = fullDateTitle(dayKey, language);

  useEffect(() => {
    if (previousSelected.current === selected && !reducedMotion) return;
    previousSelected.current = selected;
    if (reducedMotion) {
      selection.setValue(selected ? 1 : 0);
      return;
    }

    const animation = Animated.timing(selection, {
      toValue: selected ? 1 : 0,
      duration: 160,
      easing: selectionEasing,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [reducedMotion, selected, selection]);

  return (
    <View style={styles.cell}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={seconds ? t('calendar.recordedA11y', { date: dateLabel }) : dateLabel}
        accessibilityState={{ selected }}
        onPress={() => onSelect(dayKey)}
        style={({ pressed }) => [
          styles.day,
          { borderColor: today ? (darkMode ? colors.accent : colors.forest) : 'transparent' },
          pressed && { backgroundColor: colors.softGreen },
        ]}
      >
        <Animated.View
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, styles.selection, { backgroundColor: colors.softGreen, opacity: selection }]}
        />
        <Text style={[styles.dayNumber, { color: selected || today ? (darkMode ? colors.text : colors.forest) : colors.secondary }]}>{day}</Text>
        <View style={styles.dotSpace}>
          {seconds ? <View style={[styles.recordDot, { backgroundColor: darkMode ? colors.accent : colors.forest, opacity: Math.min(1, 0.45 + seconds / 3600 * 0.55) }]} /> : null}
        </View>
      </Pressable>
    </View>
  );
}

const dayCellWidth = '14.285714%';

const styles = StyleSheet.create({
  weekdays: { flexDirection: 'row', marginBottom: 6 },
  weekday: { ...typography.caption, width: dayCellWidth, textAlign: 'center', letterSpacing: 0.5 },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: dayCellWidth, height: 52, padding: 2 },
  day: { flex: 1, minHeight: 38, alignItems: 'center', justifyContent: 'center', borderRadius: radius.control, borderWidth: 1, paddingVertical: 4 },
  selection: { borderRadius: radius.control - 1 },
  dayNumber: { ...typography.bodySmall, fontSize: 12.5, lineHeight: 17, fontVariant: ['tabular-nums'] },
  dotSpace: { height: 5, marginTop: 3, justifyContent: 'center' },
  recordDot: { width: 4, height: 4, borderRadius: 2 },
});
