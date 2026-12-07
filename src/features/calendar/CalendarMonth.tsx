import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { typography } from '../../constants/theme';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useTheme } from '../../hooks/useTheme';
import { useTranslation } from '../../i18n';
import { buildMonthGrid, fullDateTitle, type MonthCursor } from './logic';
import type { MeditationRecord } from './types';

const selectionEasing = Easing.bezier(0.22, 1, 0.36, 1);
const dayCellWidth = '14.285714%';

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
  const sessionsByDay = useMemo(() => {
    const totals = new Map<string, number>();
    records.forEach((record) => totals.set(record.dayKey, (totals.get(record.dayKey) ?? 0) + 1));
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
              sessions={sessionsByDay.get(cell.key) ?? 0}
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
  sessions: number;
  selected: boolean;
  today: boolean;
  reducedMotion: boolean;
  onSelect: (dayKey: string) => void;
};

function CalendarDayCell({ day, dayKey, sessions, selected, today, reducedMotion, onSelect }: DayCellProps) {
  const { colors, darkMode } = useTheme();
  const { t, language } = useTranslation();
  const [selection] = useState(() => new Animated.Value(selected ? 1 : 0));
  const previousSelected = useRef(selected);
  const dateLabel = fullDateTitle(dayKey, language);
  const dotColor = darkMode ? colors.accent : colors.forest;

  useEffect(() => {
    if (previousSelected.current === selected && !reducedMotion) return;
    previousSelected.current = selected;
    if (reducedMotion) {
      selection.setValue(selected ? 1 : 0);
      return;
    }

    const animation = Animated.timing(selection, {
      toValue: selected ? 1 : 0,
      duration: 170,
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
        accessibilityLabel={sessions ? t('calendar.recordedA11y', { date: dateLabel }) : dateLabel}
        accessibilityState={{ selected }}
        onPress={() => onSelect(dayKey)}
        style={styles.dayPress}
      >
        <View style={styles.circle}>
          <Animated.View
            pointerEvents="none"
            style={[StyleSheet.absoluteFill, styles.selection, { backgroundColor: colors.softGreen, opacity: selection }]}
          />
          {today && !selected ? (
            <View
              pointerEvents="none"
              style={[styles.todayRing, { borderColor: darkMode ? 'rgba(247,246,242,0.32)' : 'rgba(31,58,45,0.26)' }]}
            />
          ) : null}
          <Text
            style={[
              styles.dayNumber,
              { color: selected ? (darkMode ? colors.text : colors.forest) : today ? (darkMode ? colors.accentDark : colors.forest) : colors.secondary },
              (selected || today) && styles.dayNumberStrong,
            ]}
          >
            {day}
          </Text>
        </View>
        <View style={styles.dotRow}>
          {sessions > 0 ? <View style={[styles.dot, { backgroundColor: dotColor }]} /> : null}
          {sessions >= 2 ? <View style={[styles.dot, { backgroundColor: dotColor }]} /> : null}
        </View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  weekdays: { flexDirection: 'row', marginBottom: 4 },
  weekday: { ...typography.caption, width: dayCellWidth, textAlign: 'center', letterSpacing: 0.4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: dayCellWidth, height: 46, alignItems: 'center', justifyContent: 'center' },
  dayPress: { flex: 1, alignItems: 'center', justifyContent: 'center', width: '100%' },
  circle: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  selection: { borderRadius: 17 },
  todayRing: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: 17, borderWidth: 1 },
  dayNumber: { ...typography.bodySmall, fontSize: 12.5, lineHeight: 16, fontVariant: ['tabular-nums'] },
  dayNumberStrong: { fontFamily: typography.label.fontFamily },
  dotRow: { height: 5, marginTop: 3, flexDirection: 'row', alignItems: 'center', gap: 3 },
  dot: { width: 3.5, height: 3.5, borderRadius: 2, opacity: 0.72 },
});
