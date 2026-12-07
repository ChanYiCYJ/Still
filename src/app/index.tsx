import { router, useLocalSearchParams } from 'expo-router';
import Head from 'expo-router/head';
import { ArrowRight, Music2 } from 'lucide-react-native';
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { AppShell } from '../components/AppShell';
import { BrandMark } from '../components/BrandMark';
import { MusicPickerModal } from '../components/MusicPickerModal';
import { MusicPreviewCard } from '../components/MusicPreviewCard';
import { QuietButton } from '../components/QuietButton';
import { SectionHeader } from '../components/SectionHeader';
import { SurfaceCard } from '../components/SurfaceCard';
import { fonts, layout, palette, typography } from '../constants/theme';
import { useAudio } from '../features/audio/AudioProvider';
import { builtInTracks } from '../features/audio/catalog';
import type { AudioTrack } from '../features/audio/types';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useTheme } from '../hooks/useTheme';
import { useIsDesktop, useViewportWidth } from '../hooks/useViewport';
import { categoryLabel, greetingKeyForHour, trackTitle, useTranslation } from '../i18n';
import { useStillStore } from '../store/useStillStore';

const subscribeToGreeting = () => () => {};
const getGreeting = () => greetingKeyForHour(new Date().getHours());
const getServerGreeting = () => 'home.greetingDay';

const quickDurations = [3, 5, 10];
const suggestionThemes = [
  { trackId: 'builtin-forest', labelKey: 'home.morningBreath' },
  { trackId: 'builtin-night', labelKey: 'home.sleepWell' },
  { trackId: 'builtin-relaxation', labelKey: 'home.selfLove' },
];
const cream = palette.background;
const creamMuted = 'rgba(247, 246, 242, 0.66)';
const creamFaint = 'rgba(247, 246, 242, 0.16)';
const recommendedTrack = builtInTracks.find((track) => track.category === 'Calm') ?? builtInTracks[0];

type DurationPillProps = {
  minutes: number;
  selected: boolean;
  reducedMotion: boolean;
  onPress: () => void;
};

function DurationPill({ minutes, selected, reducedMotion, onPress }: DurationPillProps) {
  const { t } = useTranslation();
  const [progress] = useState(() => new Animated.Value(selected ? 1 : 0));

  useEffect(() => {
    if (reducedMotion) {
      progress.setValue(selected ? 1 : 0);
      return;
    }
    const animation = Animated.timing(progress, {
      toValue: selected ? 1 : 0,
      duration: 240,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    });
    animation.start();
    return () => animation.stop();
  }, [progress, reducedMotion, selected]);

  const backgroundColor = progress.interpolate({
    inputRange: [0, 1],
    outputRange: ['rgba(247, 246, 242, 0)', cream],
  });
  const borderColor = progress.interpolate({
    inputRange: [0, 1],
    outputRange: ['rgba(247, 246, 242, 0.28)', cream],
  });
  const color = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [creamMuted, palette.forest],
  });
  const scale = progress.interpolate({ inputRange: [0, 1], outputRange: [1, 1.03] });

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('home.minutesA11y', { minutes })}
      accessibilityState={{ selected }}
      onPress={onPress}
    >
      <Animated.View style={[styles.minutePill, { backgroundColor, borderColor, transform: [{ scale }] }]}>
        <Animated.Text style={[styles.minuteLabel, { color }]}>
          {t('home.minutesShort', { minutes })}
        </Animated.Text>
      </Animated.View>
    </Pressable>
  );
}

export default function HomeScreen() {
  const { colors } = useTheme();
  const { t, formatMinutes } = useTranslation();
  const compact = !useIsDesktop();
  const viewportWidth = useViewportWidth();
  const cardWidth = viewportWidth >= 900 ? 150 : viewportWidth >= 700 ? 140 : 132;
  const reducedMotion = useReducedMotion();
  const greetingKey = useSyncExternalStore(subscribeToGreeting, getGreeting, getServerGreeting);
  const settings = useStillStore((state) => state.settings);
  const updateSettings = useStillStore((state) => state.updateSettings);
  const importedTracks = useStillStore((state) => state.importedTracks);
  const recent = useStillStore((state) => state.recent);
  const favorites = useStillStore((state) => state.favorites);
  const { currentTrack, status, playTrack } = useAudio();
  const [musicPickerVisible, setMusicPickerVisible] = useState(false);
  const closeMusicPicker = useCallback(() => setMusicPickerVisible(false), []);
  const openMusicPicker = useCallback(() => setMusicPickerVisible(true), []);
  const params = useLocalSearchParams<{ openPicker?: string }>();
  const handledPickerParam = useRef(false);

  useEffect(() => {
    if (!params.openPicker || handledPickerParam.current) return;
    handledPickerParam.current = true;
    setMusicPickerVisible(true);
    router.setParams({ openPicker: '' });
  }, [params.openPicker]);
  const [reveal] = useState(() => new Animated.Value(reducedMotion ? 1 : 0));
  const [rise] = useState(() => new Animated.Value(reducedMotion ? 0 : 14));

  const allTracks = useMemo(() => [...builtInTracks, ...importedTracks], [importedTracks]);
  const history = useMemo(
    () => recent
      .map((entry) => allTracks.find((track) => track.id === entry.id))
      .filter((track): track is AudioTrack => Boolean(track))
      .slice(0, 6),
    [allTracks, recent],
  );
  const suggestions = useMemo(() => {
    const shown = new Set(history.map((track) => track.id));
    const curated = suggestionThemes.flatMap((theme) => {
      const track = allTracks.find((item) => item.id === theme.trackId);
      if (!track || shown.has(track.id)) return [];
      shown.add(track.id);
      return [{ track, label: t(theme.labelKey) }];
    });
    const favored = allTracks
      .filter((track) => !shown.has(track.id) && favorites.includes(track.id))
      .map((track) => ({ track, label: t('home.favourite') }));
    favored.forEach(({ track }) => shown.add(track.id));
    const rest = allTracks
      .filter((track) => !shown.has(track.id))
      .map((track) => ({ track, label: categoryLabel(track.category, t) }));
    return [...curated, ...favored, ...rest].slice(0, 3);
  }, [allTracks, favorites, history, t]);
  const selectedMinutes = settings.defaultMinutes;
  const soundLabel = currentTrack ? trackTitle(currentTrack, t) : t('home.chooseSound');

  useEffect(() => {
    if (reducedMotion) {
      reveal.setValue(1);
      rise.setValue(0);
      return;
    }
    const animation = Animated.parallel([
      Animated.timing(reveal, { toValue: 1, duration: 420, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.timing(rise, { toValue: 0, duration: 420, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
    ]);
    animation.start();
    return () => animation.stop();
  }, [reducedMotion, reveal, rise]);

  const queueFor = (track: AudioTrack) => (
    track.origin === 'builtin'
      ? builtInTracks.filter((item) => item.category === track.category)
      : importedTracks
  );

  const openTrack = (track: AudioTrack) => {
    router.push(`/music?id=${encodeURIComponent(track.id)}`);
  };

  const beginMeditation = () => {
    const track = currentTrack ?? recommendedTrack;
    if (currentTrack && !status.playing) void playTrack(currentTrack, queueFor(currentTrack));
    router.push(`/player?id=${encodeURIComponent(track.id)}&minutes=${selectedMinutes}`);
  };

  return (
    <AppShell contentStyle={styles.content}>
      <Head><title>{t('home.pageTitle')}</title></Head>
      <Animated.View style={[styles.reveal, { opacity: reveal, transform: [{ translateY: rise }] }]}>
        <SurfaceCard tone="forest" radius="hero" padding={0} style={styles.focusCard}>
          <View style={[styles.focusInner, !compact && styles.focusInnerRoomy]}>
            <View style={styles.brandRow}>
              <BrandMark size={17} color={creamMuted} />
              <Text style={styles.brand}>STILL</Text>
            </View>
            <Text style={[typography.pageTitle, compact && typography.pageTitleCompact, styles.greeting]}>
              {t(greetingKey)}
            </Text>
            <Text style={[typography.bodySmall, styles.quote]}>
              {t('home.quote')}
            </Text>

            <View style={styles.cardDivider} />

            <Text style={styles.focusEyebrow}>{t('home.dailyFocus')}</Text>
            <Text style={[styles.focusTitle, compact && styles.focusTitleCompact]}>
              {t('home.focusTitle')}
            </Text>
            <Text style={styles.focusMeta}>
              {t('home.focusMeta', { duration: formatMinutes(selectedMinutes) })}
            </Text>
            <Text style={styles.focusDescription}>
              {t('home.focusDescription')}
            </Text>

            <View style={styles.minuteRow}>
              {quickDurations.map((minutes) => (
                <DurationPill
                  key={minutes}
                  minutes={minutes}
                  selected={minutes === selectedMinutes}
                  reducedMotion={reducedMotion}
                  onPress={() => updateSettings({ defaultMinutes: minutes })}
                />
              ))}
            </View>

            <QuietButton
              label={t('home.start')}
              icon={ArrowRight}
              variant="inverse"
              onPress={beginMeditation}
              style={styles.beginButton}
            />

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('home.chooseSoundCurrent', { title: soundLabel })}
              onPress={openMusicPicker}
              style={({ pressed }) => [styles.soundButton, pressed && styles.pressed]}
            >
              <Music2 size={15} strokeWidth={1.5} color={creamMuted} />
              <Text numberOfLines={1} style={styles.soundTitle}>{soundLabel}</Text>
              <ArrowRight size={15} strokeWidth={1.5} color={creamMuted} />
            </Pressable>
          </View>
        </SurfaceCard>

        <View style={styles.section}>
          <SectionHeader
            title={history.length ? t('home.recentlyPlayed') : t('home.findQuietMoment')}
            note={history.length ? undefined : t('home.aLittleMore')}
            actionLabel={t('home.viewAll')}
            onAction={openMusicPicker}
          />
          {history.length ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.cardRow}
            >
              {history.map((track) => (
                <MusicPreviewCard
                  key={track.id}
                  track={track}
                  label={categoryLabel(track.category, t)}
                  width={cardWidth}
                  onPress={() => openTrack(track)}
                />
              ))}
            </ScrollView>
          ) : null}

          {suggestions.length && history.length ? (
            <View style={styles.suggestHeader}>
              <Text style={[styles.suggestLabel, { color: colors.secondary }]}>{t('home.suggestedForYou')}</Text>
              <Text style={[styles.suggestNote, { color: colors.secondary }]}>{t('home.aLittleMorePeriod')}</Text>
            </View>
          ) : null}

          {suggestions.length ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.cardRow}
            >
              {suggestions.map(({ track, label }) => (
                <MusicPreviewCard
                  key={track.id}
                  track={track}
                  label={label}
                  width={cardWidth}
                  onPress={() => openTrack(track)}
                />
              ))}
            </ScrollView>
          ) : null}
        </View>

        <Text style={[styles.footer, { color: colors.secondary }]}>{t('home.footer')}</Text>
      </Animated.View>
      <MusicPickerModal visible={musicPickerVisible} onClose={closeMusicPicker} />
    </AppShell>
  );
}

const styles = StyleSheet.create({
  content: { maxWidth: layout.contentMaxWidth },
  reveal: { width: '100%' },
  focusCard: { alignSelf: 'stretch', maxWidth: 680 },
  focusInner: { padding: 26 },
  focusInnerRoomy: { padding: 40 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  brand: { ...typography.eyebrow, color: creamMuted, letterSpacing: 4 },
  greeting: { color: cream, marginTop: 16 },
  quote: { color: creamMuted, marginTop: 12, maxWidth: 440 },
  cardDivider: { height: 1, backgroundColor: creamFaint, marginVertical: 28 },
  focusEyebrow: { ...typography.eyebrow, color: creamMuted, marginBottom: 16 },
  focusTitle: { ...typography.heroTitle, color: cream },
  focusTitleCompact: typography.heroTitleCompact,
  focusMeta: { ...typography.auxiliary, color: creamMuted, marginTop: 12, letterSpacing: 0.3 },
  focusDescription: { ...typography.bodySmall, color: 'rgba(247, 246, 242, 0.74)', marginTop: 8, maxWidth: 380 },
  minuteRow: { flexDirection: 'row', gap: 10, marginTop: 24 },
  minutePill: {
    minHeight: 36,
    paddingHorizontal: 16,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  minuteLabel: { ...typography.caption, letterSpacing: 0.4 },
  beginButton: { alignSelf: 'flex-start', minHeight: 54, paddingHorizontal: 30, marginTop: 28 },
  soundButton: {
    alignSelf: 'flex-start',
    maxWidth: 300,
    minHeight: 44,
    marginTop: 14,
    paddingHorizontal: 17,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(247, 246, 242, 0.24)',
    backgroundColor: 'rgba(247, 246, 242, 0.06)',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  soundTitle: { ...typography.bodySmall, flexShrink: 1, color: cream, letterSpacing: 0.1 },
  pressed: { opacity: 0.66 },
  section: { marginTop: 44 },
  cardRow: { gap: 14, paddingRight: 8 },
  suggestHeader: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', gap: 8, marginTop: 26, marginBottom: 12 },
  suggestLabel: { ...typography.eyebrow, letterSpacing: 1.6 },
  suggestNote: { ...typography.auxiliary },
  footer: { fontFamily: fonts.medium, fontSize: 11.5, letterSpacing: 0.3, textAlign: 'center', marginTop: 52 },
});
