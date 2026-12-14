import { useState } from 'react';
import { LayoutChangeEvent, StyleSheet, Text, View } from 'react-native';
import { SurfaceCard } from '../../components/SurfaceCard';
import { fonts } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';
import { useTranslation } from '../../i18n';
import { useStillStore } from '../../store/useStillStore';
import { MonthlyRings, monthlyRingColors } from './MonthlyRings';

type Summary = {
  totalSeconds: number;
  sessions: number;
  activeDays: number;
};

type Props = {
  summary: Summary;
};

/**
 * One calm panel for the month: three readings with their own accent colours
 * on the left, three matching goal rings on the right.
 */
export function MonthlyStatsPanel({ summary }: Props) {
  const { colors, darkMode } = useTheme();
  const { t, language } = useTranslation();
  const monthlyGoals = useStillStore((state) => state.settings.monthlyGoals);
  const [width, setWidth] = useState(0);
  const palette = monthlyRingColors[darkMode ? 'dark' : 'light'];

  const innerWidth = width > 0 ? width : 320;
  const stacked = innerWidth < 280;
  const padding = innerWidth < 380 ? 16 : 22;
  const ringSize = stacked
    ? Math.min(132, Math.round(innerWidth - padding * 2))
    : Math.min(180, Math.max(104, Math.round(innerWidth * 0.32)));
  const valueSize = Math.round(Math.min(26, Math.max(19, innerWidth * 0.055)));

  const totalSeconds = Math.round(summary.totalSeconds);
  const averageSeconds = summary.sessions > 0 ? totalSeconds / summary.sessions : null;
  const format = (value: number) => value.toLocaleString(language);
  const timeIsSeconds = totalSeconds > 0 && totalSeconds < 60;
  const averageIsSeconds = averageSeconds !== null && averageSeconds < 60;

  const onLayout = (event: LayoutChangeEvent) => {
    const next = Math.round(event.nativeEvent.layout.width);
    if (next !== width) setWidth(next);
  };

  return (
    <SurfaceCard tone="softGreen" radius="lg" padding={0} style={styles.card}>
      <View onLayout={onLayout} style={{ padding }}>
        <View style={[styles.content, stacked ? styles.contentStacked : styles.contentRow]}>
          <View style={styles.grid}>
            <View style={styles.gridRow}>
              <Metric
                label={t('calendar.totalTime')}
                value={format(timeIsSeconds ? totalSeconds : Math.round(totalSeconds / 60))}
                unit={t(timeIsSeconds ? 'calendar.secondsShort' : 'calendar.minutesShort')}
                color={palette.minutes}
                valueSize={valueSize}
              />
              <Metric
                label={t('calendar.sessionsLabel')}
                value={format(summary.sessions)}
                unit={t('calendar.sessionsShort')}
                color={palette.sessions}
                valueSize={valueSize}
              />
            </View>
            <View style={styles.gridRow}>
              <Metric
                label={t('calendar.activeDaysLabel')}
                value={format(summary.activeDays)}
                unit={t('calendar.daysShort')}
                color={palette.days}
                valueSize={valueSize}
              />
              <Metric
                label={t('calendar.avgSession')}
                value={averageSeconds === null ? '—' : format(Math.round(averageIsSeconds ? averageSeconds : averageSeconds / 60))}
                unit={averageSeconds === null ? '' : t(averageIsSeconds ? 'calendar.secondsShort' : 'calendar.minutesShort')}
                color={colors.secondary}
                valueSize={valueSize}
                muted
              />
            </View>
          </View>

          <View style={[styles.rings, stacked && styles.ringsStacked]}>
            <MonthlyRings
              totalSeconds={summary.totalSeconds}
              sessions={summary.sessions}
              days={summary.activeDays}
              size={ringSize}
              goals={monthlyGoals}
            />
          </View>
        </View>
      </View>
    </SurfaceCard>
  );
}

type MetricProps = {
  label: string;
  value: string;
  unit: string;
  color: string;
  valueSize: number;
  muted?: boolean;
};

function Metric({ label, value, unit, color, valueSize, muted = false }: MetricProps) {
  const { colors } = useTheme();
  return (
    <View
      accessible
      accessibilityLabel={`${label} ${value}${unit ? ` ${unit}` : ''}`}
      style={styles.metric}
    >
      <View style={[styles.marker, { backgroundColor: color, opacity: muted ? 0.32 : 0.9 }]} />
      <View style={styles.metricCopy}>
        <View style={styles.valueRow}>
          <Text
            numberOfLines={1}
            style={[styles.value, { color: muted ? colors.secondary : colors.text, fontSize: valueSize, lineHeight: Math.round(valueSize * 1.2) }]}
          >
            {value}
          </Text>
          {unit ? (
            <Text numberOfLines={1} style={[styles.unit, { color: colors.secondary }]}>{unit}</Text>
          ) : null}
        </View>
        <Text numberOfLines={2} style={[styles.label, { color: colors.secondary }]}>{label}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { marginBottom: 20 },
  content: { width: '100%', maxWidth: 560, alignSelf: 'center', alignItems: 'center', gap: 20 },
  contentRow: { flexDirection: 'row', justifyContent: 'space-between' },
  contentStacked: { flexDirection: 'column', alignItems: 'stretch', gap: 16 },
  grid: { flex: 1, minWidth: 0, maxWidth: 340, gap: 14 },
  gridRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  metric: { width: '47%', flexDirection: 'row', gap: 9 },
  marker: { width: 3, height: 30, borderRadius: 2, marginTop: 3 },
  metricCopy: { flex: 1, minWidth: 0 },
  valueRow: { flexDirection: 'row', alignItems: 'baseline', gap: 3 },
  value: {
    fontFamily: fonts.semibold,
    letterSpacing: -0.3,
    fontVariant: ['tabular-nums'],
  },
  unit: { fontFamily: fonts.medium, fontSize: 10.5, letterSpacing: 0.1 },
  label: { marginTop: 1, fontFamily: fonts.regular, fontSize: 10.5, lineHeight: 15 },
  rings: { flexShrink: 0 },
  ringsStacked: { alignSelf: 'center' },
});
