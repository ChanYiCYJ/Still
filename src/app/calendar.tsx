import { Image } from 'expo-image';
import { router } from 'expo-router';
import Head from 'expo-router/head';
import { Activity, ChevronDown, ChevronLeft, ChevronRight, Music2, Play, Wind } from 'lucide-react-native';
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { AppShell } from '../components/AppShell';
import { IconButton } from '../components/IconButton';
import { QuietButton } from '../components/QuietButton';
import { SurfaceCard } from '../components/SurfaceCard';
import { fonts, radius, typography } from '../constants/theme';
import { builtInTracks } from '../features/audio/catalog';
import type { AudioTrack } from '../features/audio/types';
import { coverSourceForTrack } from '../features/background/covers';
import { CalendarMonth } from '../features/calendar/CalendarMonth';
import {
  dateFromDayKey,
  dayKeyForDate,
  dayKeyForParts,
  daysInMonth,
  formatClockTime,
  formatStillness,
  fullDateTitle,
  monthCursorForDate,
  monthTitle,
  recordsForDay,
  recordsForMonth,
  shiftMonth,
  summarizeMonth,
} from '../features/calendar/logic';
import type { MeditationRecord, MeditationSource } from '../features/calendar/types';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useTheme } from '../hooks/useTheme';
import { useViewportWidth } from '../hooks/useViewport';
import { trackTitle, useTranslation } from '../i18n';
import { useStillStore } from '../store/useStillStore';

const subscribeToDay = (onChange: () => void) => {
  const interval = setInterval(onChange, 60_000);
  return () => clearInterval(interval);
};
const getTodayKey = () => dayKeyForDate(new Date());
const getServerDayKey = () => '';

const entryEasing = Easing.bezier(0.22, 1, 0.36, 1);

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
  const viewportWidth = useViewportWidth();
  const wide = viewportWidth >= 980;
  const compact = viewportWidth > 0 && viewportWidth < 720;
  const [monthOpacity] = useState(() => new Animated.Value(1));
  const [monthDirection, setMonthDirection] = useState(1);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const previousMonthKey = useRef('');
  const records = useStillStore((state) => state.meditationRecords);
  const importedTracks = useStillStore((state) => state.importedTracks);
  const todayKey = useSyncExternalStore(subscribeToDay, getTodayKey, getServerDayKey);
  const currentMonth = useMemo(() => todayKey ? monthCursorForDate(dateFromDayKey(todayKey)) : null, [todayKey]);
  const [monthOverride, setMonthOverride] = useState<typeof currentMonth>(null);
  const [selectedOverride, setSelectedOverride] = useState<string | null>(null);
  const visibleMonth = monthOverride ?? currentMonth;
  const selectedDay = selectedOverride ?? todayKey;
  const monthRecords = useMemo(() => visibleMonth ? recordsForMonth(records, visibleMonth) : [], [records, visibleMonth]);
  const monthSummary = useMemo(() => summarizeMonth(monthRecords), [monthRecords]);
  const dayRecords = useMemo(() => recordsForDay(records, selectedDay), [records, selectedDay]);
  const daySummary = useMemo(() => summarizeMonth(dayRecords), [dayRecords]);
  const isCurrentMonth = Boolean(visibleMonth && currentMonth && visibleMonth.year === currentMonth.year && visibleMonth.month === currentMonth.month);
  const visibleMonthKey = visibleMonth ? `${visibleMonth.year}-${visibleMonth.month}` : '';
  const tracksByTitle = useMemo(() => {
    const map = new Map<string, AudioTrack>();
    [...builtInTracks, ...importedTracks].forEach((track) => map.set(track.title, track));
    return map;
  }, [importedTracks]);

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
      easing: entryEasing,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [monthOpacity, reducedMotion, visibleMonthKey]);

  const prepareMonthTransition = (direction: number) => {
    setMonthDirection(direction);
    if (!reducedMotion) monthOpacity.setValue(0);
  };

  const selectDay = (dayKey: string) => {
    setSelectedOverride(dayKey);
    setExpandedId(null);
  };

  const changeMonth = (amount: number) => {
    if (!visibleMonth) return;
    const next = shiftMonth(visibleMonth, amount);
    if (currentMonth) {
      const nextIndex = next.year * 12 + next.month;
      const currentIndex = currentMonth.year * 12 + currentMonth.month;
      if (nextIndex > currentIndex) return;
    }
    const previousDay = selectedDay ? Number(selectedDay.slice(8, 10)) : 1;
    const day = Math.min(Number.isFinite(previousDay) && previousDay > 0 ? previousDay : 1, daysInMonth(next));
    prepareMonthTransition(amount);
    setMonthOverride(next);
    setSelectedOverride(dayKeyForParts(next.year, next.month, day));
    setExpandedId(null);
  };

  const returnToday = () => {
    if (visibleMonth && currentMonth && !isCurrentMonth) {
      const currentIndex = currentMonth.year * 12 + currentMonth.month;
      const visibleIndex = visibleMonth.year * 12 + visibleMonth.month;
      prepareMonthTransition(currentIndex > visibleIndex ? 1 : -1);
    }
    setMonthOverride(null);
    setSelectedOverride(null);
    setExpandedId(null);
  };

  const startMeditation = () => {
    router.push('/?openPicker=1');
  };

  return (
    <AppShell>
      <Head><title>{`${t('calendar.title')} · Still`}</title></Head>
      <View style={styles.pageHeader}>
        <Text style={[compact ? typography.pageTitleCompact : typography.pageTitle, { color: colors.text }]}>
          {t('calendar.title')}
        </Text>
        <Text style={[styles.pageSubtitle, { color: colors.secondary }]}>{t('calendar.subtitle')}</Text>
      </View>

      {visibleMonth && todayKey ? (
        <View style={wide ? styles.columns : undefined}>
          <View style={wide ? styles.mainColumn : undefined}>
            <View style={styles.monthHeader}>
              <Text style={[styles.monthTitle, { color: colors.text }]} numberOfLines={1}>
                {monthTitle(visibleMonth, language)}
              </Text>
              <View style={styles.monthActions}>
                <IconButton
                  icon={ChevronLeft}
                  label={t('calendar.previousMonth')}
                  onPress={() => changeMonth(-1)}
                  color={colors.secondary}
                  size={18}
                />
                <QuietButton label={t('calendar.today')} variant="text" onPress={returnToday} style={styles.todayButton} />
                <IconButton
                  icon={ChevronRight}
                  label={t('calendar.nextMonth')}
                  onPress={() => changeMonth(1)}
                  color={colors.secondary}
                  size={18}
                  disabled={isCurrentMonth}
                />
              </View>
            </View>

            <Text style={[styles.scopeLabel, { color: colors.secondary }]}>
              {isCurrentMonth ? t('calendar.thisMonth') : t('calendar.monthOverview')}
            </Text>
            <View style={styles.statsRow}>
              <StatCard value={formatStillness(monthSummary.totalSeconds, language)} label={t('calendar.totalTime')} />
              <StatCard value={String(monthSummary.sessions)} label={t('calendar.sessionsLabel')} />
              <StatCard value={String(monthSummary.activeDays)} label={t('calendar.activeDaysLabel')} />
            </View>

            <Animated.View
              style={[
                styles.calendarCardWrap,
                {
                  opacity: monthOpacity,
                  transform: [{
                    translateX: monthOpacity.interpolate({ inputRange: [0, 1], outputRange: [monthDirection * 8, 0] }),
                  }],
                },
              ]}
            >
              <SurfaceCard padding={compact ? 14 : 18}>
                <CalendarMonth
                  month={visibleMonth}
                  selectedDay={selectedDay}
                  todayKey={todayKey}
                  records={monthRecords}
                  onSelect={selectDay}
                />
              </SurfaceCard>
            </Animated.View>
          </View>

          <View style={wide ? styles.sideColumn : undefined}>
            <View style={[styles.detailSection, !wide && styles.detailSectionStacked]}>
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
                  {dayRecords.map((record) => {
                    const track = tracksByTitle.get(record.title) ?? null;
                    const expanded = expandedId === record.id;
                    return (
                      <View key={record.id}>
                        <Pressable
                          accessibilityRole="button"
                          accessibilityState={{ expanded }}
                          accessibilityLabel={recordedTitle(record, t)}
                          onPress={() => setExpandedId(expanded ? null : record.id)}
                          style={({ pressed }) => [styles.recordRow, pressed && styles.recordRowPressed]}
                        >
                          {track ? (
                            <Image source={coverSourceForTrack(track)} style={styles.recordCover} contentFit="cover" transition={160} />
                          ) : (
                            <View style={[styles.recordCover, styles.recordCoverIcon, { backgroundColor: colors.softGreen }]}>
                              {record.source === 'free' ? (
                                <Wind size={16} strokeWidth={1.6} color={colors.forest} />
                              ) : record.source === 'breathing' ? (
                                <Activity size={16} strokeWidth={1.6} color={colors.forest} />
                              ) : (
                                <Music2 size={16} strokeWidth={1.6} color={colors.forest} />
                              )}
                            </View>
                          )}
                          <View style={styles.recordCopy}>
                            <Text numberOfLines={1} style={[styles.recordTitle, { color: colors.text }]}>
                              {recordedTitle(record, t)}
                            </Text>
                            <Text style={[styles.recordMeta, { color: colors.secondary }]}>
                              {formatClockTime(record.startedAt, language)} · {formatStillness(record.durationSeconds, language)}
                            </Text>
                          </View>
                          <Animated.View style={{ transform: [{ rotate: expanded ? '180deg' : '0deg' }] }}>
                            <ChevronDown size={16} strokeWidth={1.6} color={colors.secondary} />
                          </Animated.View>
                        </Pressable>
                        {expanded ? (
                          <View style={[styles.recordDetail, { borderColor: colors.divider }]}>
                            <DetailLine label={t('calendar.recordStart')} value={formatClockTime(record.startedAt, language)} />
                            <DetailLine label={t('calendar.recordEnd')} value={formatClockTime(record.endedAt, language)} />
                            <DetailLine label={t('calendar.recordSource')} value={t(sourceLabelKeys[record.source])} />
                          </View>
                        ) : null}
                      </View>
                    );
                  })}
                </View>
              ) : (
                <View style={styles.emptyDay}>
                  <Text style={[styles.emptyTitle, { color: colors.text }]}>{t('calendar.noRecord')}</Text>
                  <Text style={[styles.emptyCopy, { color: colors.secondary }]}>{t('calendar.noRecordCopy')}</Text>
                  <QuietButton label={t('calendar.beginQuietMoment')} icon={Play} onPress={startMeditation} style={styles.beginButton} />
                </View>
              )}
            </View>

            {monthRecords.length ? (
              <View style={[styles.reviewSection, { borderTopColor: colors.divider }]}>
                <Text style={[styles.reviewTitle, { color: colors.secondary }]}>{t('calendar.monthlyReview').toUpperCase()}</Text>
                <View style={styles.reviewGrid}>
                  <ReviewItem label={t('calendar.totalTime')} value={formatStillness(monthSummary.totalSeconds, language)} />
                  <ReviewItem label={t('calendar.sessionsLabel')} value={String(monthSummary.sessions)} />
                  <ReviewItem label={t('calendar.longestSession')} value={formatStillness(monthSummary.longestSeconds, language)} />
                  <ReviewItem
                    label={t('calendar.lastSession')}
                    value={monthSummary.latestDayKey ? fullDateTitle(monthSummary.latestDayKey, language) : '—'}
                  />
                </View>
              </View>
            ) : null}
          </View>
        </View>
      ) : null}
    </AppShell>
  );
}

function StatCard({ value, label }: { value: string; label: string }) {
  const { colors } = useTheme();
  return (
    <SurfaceCard tone="softGreen" radius="md" padding={14} style={styles.statCard}>
      <Text numberOfLines={1} style={[styles.statValue, { color: colors.forest }]}>{value}</Text>
      <Text numberOfLines={2} style={[styles.statLabel, { color: colors.secondary }]}>{label}</Text>
    </SurfaceCard>
  );
}

function DetailLine({ label, value }: { label: string; value: string }) {
  const { colors } = useTheme();
  return (
    <View style={styles.detailLine}>
      <Text style={[styles.detailLabel, { color: colors.secondary }]}>{label}</Text>
      <Text style={[styles.detailValue, { color: colors.text }]}>{value}</Text>
    </View>
  );
}

function ReviewItem({ label, value }: { label: string; value: string }) {
  const { colors } = useTheme();
  return (
    <View style={styles.reviewItem}>
      <Text style={[styles.reviewLabel, { color: colors.secondary }]}>{label}</Text>
      <Text style={[styles.reviewValue, { color: colors.text }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pageHeader: { marginBottom: 26 },
  pageSubtitle: { ...typography.body, marginTop: 8 },
  columns: { flexDirection: 'row', alignItems: 'flex-start', gap: 28 },
  mainColumn: { flex: 1.02, minWidth: 0 },
  sideColumn: { flex: 0.98, minWidth: 0 },
  monthHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 18 },
  monthTitle: { fontFamily: fonts.semibold, fontSize: 21, lineHeight: 27, letterSpacing: -0.3, flexShrink: 1 },
  monthActions: { flexDirection: 'row', alignItems: 'center', flexShrink: 0 },
  todayButton: { minHeight: 38, paddingHorizontal: 10 },
  scopeLabel: { ...typography.caption, letterSpacing: 1.2, textTransform: 'uppercase', marginBottom: 10 },
  statsRow: { flexDirection: 'row', gap: 10, marginBottom: 20 },
  statCard: { flex: 1, minWidth: 0 },
  statValue: { fontFamily: fonts.semibold, fontSize: 20, lineHeight: 26, letterSpacing: -0.2, fontVariant: ['tabular-nums'] },
  statLabel: { ...typography.caption, marginTop: 4, fontSize: 10, lineHeight: 14 },
  calendarCardWrap: { marginBottom: 6 },
  detailSection: { marginTop: 0 },
  detailSectionStacked: { marginTop: 26 },
  dayHead: { gap: 4, marginBottom: 12 },
  dayTitle: { fontFamily: fonts.semibold, fontSize: 18, lineHeight: 24, letterSpacing: -0.2 },
  daySummary: { ...typography.auxiliary },
  records: { gap: 2 },
  recordRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderRadius: radius.control },
  recordRowPressed: { opacity: 0.65 },
  recordCover: { width: 42, height: 42, borderRadius: 12 },
  recordCoverIcon: { alignItems: 'center', justifyContent: 'center' },
  recordCopy: { flex: 1, minWidth: 0 },
  recordTitle: { fontFamily: fonts.medium, fontSize: 13.5, lineHeight: 19 },
  recordMeta: { fontFamily: fonts.regular, fontSize: 11.5, lineHeight: 17, marginTop: 2, fontVariant: ['tabular-nums'] },
  recordDetail: {
    borderLeftWidth: StyleSheet.hairlineWidth,
    marginLeft: 54,
    paddingLeft: 12,
    paddingBottom: 10,
    gap: 5,
  },
  detailLine: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 },
  detailLabel: { fontFamily: fonts.regular, fontSize: 11.5 },
  detailValue: { fontFamily: fonts.medium, fontSize: 11.5, fontVariant: ['tabular-nums'] },
  emptyDay: { paddingTop: 4 },
  emptyTitle: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 21 },
  emptyCopy: { fontFamily: fonts.regular, fontSize: 12.5, lineHeight: 20, maxWidth: 340, marginTop: 5 },
  beginButton: { marginTop: 16, alignSelf: 'flex-start' },
  reviewSection: { marginTop: 30, paddingTop: 18, borderTopWidth: StyleSheet.hairlineWidth },
  reviewTitle: { ...typography.eyebrow, marginBottom: 14 },
  reviewGrid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 16 },
  reviewItem: { width: '50%', paddingRight: 12 },
  reviewLabel: { fontFamily: fonts.regular, fontSize: 11, lineHeight: 16 },
  reviewValue: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 20, marginTop: 3, fontVariant: ['tabular-nums'] },
});
