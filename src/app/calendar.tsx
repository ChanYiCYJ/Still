import { router } from 'expo-router';
import Head from 'expo-router/head';
import { ChevronLeft, ChevronRight, Play } from 'lucide-react-native';
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { AppShell } from '../components/AppShell';
import { IconButton } from '../components/IconButton';
import { QuietButton } from '../components/QuietButton';
import { fonts } from '../constants/theme';
import { CalendarMonth } from '../features/calendar/CalendarMonth';
import { builtInTracks } from '../features/audio/catalog';
import {
  dateFromDayKey,
  dayKeyForDate,
  dayKeyForParts,
  formatClockTime,
  formatStillness,
  fullDateTitle,
  monthCursorForDate,
  monthTitle,
  recordsForDay,
  recordsForMonth,
  shiftMonth,
  summarizeRecords,
} from '../features/calendar/logic';
import type { MeditationRecord, MeditationSource } from '../features/calendar/types';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useTheme } from '../hooks/useTheme';
import { trackTitle, useTranslation } from '../i18n';
import { useStillStore } from '../store/useStillStore';

const subscribeToDay = (onChange: () => void) => {
  const interval = setInterval(onChange, 60_000);
  return () => clearInterval(interval);
};
const getTodayKey = () => dayKeyForDate(new Date());
const getServerDayKey = () => '';

const calendarEasing = Easing.bezier(0.22, 1, 0.36, 1);

const sourceLabelKeys: Record<MeditationSource, string> = {
  builtin: 'calendar.sourceBuiltIn',
  local: 'calendar.sourceLocal',
  free: 'calendar.sourceFree',
  breathing: 'calendar.sourceBreathing',
};

function recordedTitle(record: MeditationRecord, t: ReturnType<typeof useTranslation>['t']) {
  if (record.source === 'free') return t('calendar.sourceFree');
  if (record.source === 'breathing') return t('calendar.sourceBreathing');
  if (record.source === 'builtin') {
    const track = builtInTracks.find((item) => item.title === record.title);
    return track ? trackTitle(track, t) : record.title;
  }
  return record.title;
}

export default function CalendarScreen() {
  const { colors } = useTheme();
  const { t, language } = useTranslation();
  const reducedMotion = useReducedMotion();
  const [monthOpacity] = useState(() => new Animated.Value(1));
  const [monthDirection, setMonthDirection] = useState(1);
  const previousMonthKey = useRef('');
  const records = useStillStore((state) => state.meditationRecords);
  const defaultMinutes = useStillStore((state) => state.settings.defaultMinutes);
  const todayKey = useSyncExternalStore(subscribeToDay, getTodayKey, getServerDayKey);
  const currentMonth = useMemo(() => todayKey ? monthCursorForDate(dateFromDayKey(todayKey)) : null, [todayKey]);
  const [monthOverride, setMonthOverride] = useState<typeof currentMonth>(null);
  const [selectedOverride, setSelectedOverride] = useState<string | null>(null);
  const visibleMonth = monthOverride ?? currentMonth;
  const selectedDay = selectedOverride ?? todayKey;
  const monthRecords = useMemo(() => visibleMonth ? recordsForMonth(records, visibleMonth) : [], [records, visibleMonth]);
  const monthSummary = useMemo(() => summarizeRecords(monthRecords), [monthRecords]);
  const activeDays = useMemo(() => new Set(monthRecords.map((record) => record.dayKey)).size, [monthRecords]);
  const dayRecords = useMemo(() => recordsForDay(records, selectedDay), [records, selectedDay]);
  const daySummary = useMemo(() => summarizeRecords(dayRecords), [dayRecords]);
  const isCurrentMonth = visibleMonth && currentMonth && visibleMonth.year === currentMonth.year && visibleMonth.month === currentMonth.month;
  const visibleMonthKey = visibleMonth ? `${visibleMonth.year}-${visibleMonth.month}` : '';

  useEffect(() => {
    if (reducedMotion) {
      monthOpacity.setValue(1);
      return;
    }
    if (!visibleMonthKey || previousMonthKey.current === visibleMonthKey) return;
    const firstMonth = !previousMonthKey.current;
    previousMonthKey.current = visibleMonthKey;
    if (firstMonth) return;

    monthOpacity.setValue(0);
    const animation = Animated.timing(monthOpacity, {
      toValue: 1,
      duration: 220,
      easing: calendarEasing,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [monthOpacity, reducedMotion, visibleMonthKey]);

  const prepareMonthTransition = (direction: number) => {
    setMonthDirection(direction);
    if (!reducedMotion) monthOpacity.setValue(0);
  };

  const changeMonth = (amount: number) => {
    if (!visibleMonth) return;
    const next = shiftMonth(visibleMonth, amount);
    prepareMonthTransition(amount);
    setMonthOverride(next);
    setSelectedOverride(dayKeyForParts(next.year, next.month, 1));
  };

  const returnToday = () => {
    if (visibleMonth && currentMonth && !isCurrentMonth) {
      const currentIndex = currentMonth.year * 12 + currentMonth.month;
      const visibleIndex = visibleMonth.year * 12 + visibleMonth.month;
      prepareMonthTransition(currentIndex > visibleIndex ? 1 : -1);
    }
    setMonthOverride(null);
    setSelectedOverride(null);
  };

  return (
    <AppShell>
      <Head><title>{t('home.pageTitle')}</title></Head>
      <View style={styles.pageHeader}>
        <Text style={[styles.pageTitle, { color: colors.text }]}>{t('calendar.title')}</Text>
        <Text style={[styles.pageSubtitle, { color: colors.secondary }]}>{t('calendar.subtitle')}</Text>
      </View>
      {visibleMonth && todayKey ? (
        <>
          <View style={styles.monthHeader}>
            <View style={styles.monthCopy}>
              <Text style={[styles.monthTitle, { color: colors.text }]}>{monthTitle(visibleMonth, language)}</Text>
            </View>
            <View style={styles.monthActions}>
              <IconButton icon={ChevronLeft} label={t('calendar.previousMonth')} onPress={() => changeMonth(-1)} color={colors.secondary} />
              <QuietButton label={t('calendar.today')} variant="text" onPress={returnToday} />
              <IconButton icon={ChevronRight} label={t('calendar.nextMonth')} onPress={() => changeMonth(1)} color={colors.secondary} />
            </View>
          </View>

          <View style={styles.statsRow}>
            <StatRing value={formatStillness(monthSummary.totalSeconds, language)} label={t('calendar.totalTime')} />
            <StatRing value={String(monthSummary.sessions)} label={t('calendar.sessionsLabel')} />
            <StatRing value={String(activeDays)} label={t('calendar.activeDaysLabel')} />
          </View>

          <Animated.View style={{
            opacity: monthOpacity,
            transform: [{
              translateX: monthOpacity.interpolate({ inputRange: [0, 1], outputRange: [monthDirection * 8, 0] }),
            }],
          }}>
            <CalendarMonth month={visibleMonth} selectedDay={selectedDay} todayKey={todayKey} records={monthRecords} onSelect={setSelectedOverride} />
          </Animated.View>

          <View style={[styles.dayDetails, { borderTopColor: colors.divider }]}>
            <View style={styles.dayHead}>
              <Text style={[styles.dayTitle, { color: colors.text }]}>{fullDateTitle(selectedDay, language)}</Text>
              {dayRecords.length ? (
                <Text style={[styles.daySummary, { color: colors.secondary }]}>
                  {formatStillness(daySummary.totalSeconds, language)} · {daySummary.sessions}{' '}
                  {t(daySummary.sessions === 1 ? 'common.session' : 'common.sessions')}
                </Text>
              ) : null}
            </View>
            {dayRecords.length ? (
              <View style={styles.records}>
                {dayRecords.map((record) => (
                  <View key={record.id} style={[styles.recordRow, { borderColor: colors.divider }]}>
                    <View style={styles.recordCopy}>
                      <Text numberOfLines={1} style={[styles.recordTitle, { color: colors.text }]}>{recordedTitle(record, t)}</Text>
                      <Text style={[styles.recordMeta, { color: colors.secondary }]}>
                        {record.source === 'free' || record.source === 'breathing'
                          ? ''
                          : `${t(sourceLabelKeys[record.source])} · `}
                        {formatClockTime(record.startedAt, language)}–{formatClockTime(record.endedAt, language)}
                      </Text>
                    </View>
                    <Text style={[styles.recordDuration, { color: colors.text }]}>{formatStillness(record.durationSeconds, language)}</Text>
                  </View>
                ))}
              </View>
            ) : (
              <View style={styles.emptyDay}>
                <Text style={[styles.emptyTitle, { color: colors.text }]}>{t('calendar.noRecord')}</Text>
                <Text style={[styles.emptyCopy, { color: colors.secondary }]}>{t('calendar.noRecordCopy')}</Text>
                <QuietButton label={t('calendar.beginQuietMoment')} icon={Play} variant="text" onPress={() => router.push(`/player?mode=free&minutes=${defaultMinutes}`)} style={styles.beginButton} />
              </View>
            )}
          </View>
        </>
      ) : null}
    </AppShell>
  );
}

function StatRing({ value, label }: { value: string; label: string }) {
  const { colors, darkMode } = useTheme();
  return (
    <View style={styles.stat}>
      <View style={[styles.statRing, { borderColor: darkMode ? 'rgba(247,246,242,0.18)' : 'rgba(31,58,45,0.16)' }]}>
        <View style={[styles.statHalo, { backgroundColor: darkMode ? colors.surface : colors.softGreen, opacity: darkMode ? 0.5 : 0.75 }]} />
        <Text numberOfLines={1} style={[styles.statValue, { color: darkMode ? colors.text : colors.forest }]}>{value}</Text>
      </View>
      <Text style={[styles.statLabel, { color: colors.secondary }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pageHeader: { marginBottom: 24 },
  pageTitle: { fontFamily: fonts.semibold, fontSize: 28, lineHeight: 35, letterSpacing: -0.6 },
  pageSubtitle: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 20, marginTop: 7 },
  monthHeader: { flexDirection: 'row', flexWrap: 'nowrap', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 22 },
  monthCopy: { flexShrink: 1, minWidth: 0 },
  monthTitle: { fontFamily: fonts.semibold, fontSize: 20, lineHeight: 26, letterSpacing: -0.3 },
  monthActions: { flexDirection: 'row', alignItems: 'center', gap: 0, flexShrink: 0 },
  statsRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start', gap: 26, marginBottom: 28 },
  stat: { alignItems: 'center', gap: 8, minWidth: 78 },
  statRing: { width: 76, height: 76, borderRadius: 38, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  statHalo: { position: 'absolute', width: 58, height: 58, borderRadius: 29 },
  statValue: { fontFamily: fonts.semibold, fontSize: 17, lineHeight: 22, letterSpacing: -0.2, fontVariant: ['tabular-nums'], textAlign: 'center' },
  statLabel: { fontFamily: fonts.medium, fontSize: 10.5, letterSpacing: 0.2 },
  dayDetails: { marginTop: 28, borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 20 },
  dayHead: { gap: 5 },
  dayTitle: { fontFamily: fonts.semibold, fontSize: 18, lineHeight: 24, letterSpacing: -0.2 },
  daySummary: { fontFamily: fonts.regular, fontSize: 12 },
  records: { marginTop: 10 },
  recordRow: { flexDirection: 'row', alignItems: 'center', gap: 18, borderBottomWidth: StyleSheet.hairlineWidth, paddingVertical: 14 },
  recordCopy: { flex: 1, minWidth: 0 },
  recordTitle: { fontFamily: fonts.medium, fontSize: 13.5 },
  recordMeta: { fontFamily: fonts.regular, fontSize: 11, lineHeight: 16, marginTop: 3 },
  recordDuration: { fontFamily: fonts.medium, fontSize: 12, fontVariant: ['tabular-nums'] },
  emptyDay: { alignItems: 'flex-start' },
  emptyTitle: { fontFamily: fonts.medium, fontSize: 13.5, marginTop: 6 },
  emptyCopy: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 19, maxWidth: 470, marginTop: 4 },
  beginButton: { marginTop: 10, marginLeft: -18 },
});
