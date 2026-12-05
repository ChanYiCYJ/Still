import { router } from 'expo-router';
import { ArrowLeft, ArrowRight, Heart } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { IconButton } from '../../components/IconButton';
import { MusicPickerModal } from '../../components/MusicPickerModal';
import { QuietButton } from '../../components/QuietButton';
import { SceneBackground } from '../../components/SceneBackground';
import { SurfaceCard } from '../../components/SurfaceCard';
import { layout, spacing, typography } from '../../constants/theme';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useTheme } from '../../hooks/useTheme';
import { useIsDesktop, useViewportHeight } from '../../hooks/useViewport';
import { categoryLabel, trackDescription, trackTitle, useTranslation } from '../../i18n';
import { useStillStore } from '../../store/useStillStore';
import { formatTime } from '../../utils/format';
import { useAudio } from './AudioProvider';
import { builtInTracks } from './catalog';
import type { AudioTrack } from './types';

export function MusicDetail({ track }: { track: AudioTrack }) {
  const { colors } = useTheme();
  const { t, formatMinutes } = useTranslation();
  const desktop = useIsDesktop();
  const viewportHeight = useViewportHeight();
  const reducedMotion = useReducedMotion();
  const settings = useStillStore((state) => state.settings);
  const favorites = useStillStore((state) => state.favorites);
  const toggleFavorite = useStillStore((state) => state.toggleFavorite);
  const importedTracks = useStillStore((state) => state.importedTracks);
  const { currentTrack, playTrack, stop } = useAudio();
  const [pickerVisible, setPickerVisible] = useState(false);
  const [reveal] = useState(() => new Animated.Value(reducedMotion ? 1 : 0));
  const [rise] = useState(() => new Animated.Value(reducedMotion ? 0 : 10));
  const handoffRef = useRef(false);
  const stopRef = useRef(stop);

  useEffect(() => {
    stopRef.current = stop;
  }, [stop]);

  // A preview belongs to this screen only. Leaving the sound or the screen
  // releases it, unless the audio is being handed to the Player.
  useEffect(() => () => {
    if (!handoffRef.current) stopRef.current();
  }, [track.id]);

  const duration = track.duration;
  const favorite = favorites.includes(track.id);
  const queue = track.origin === 'builtin'
    ? builtInTracks.filter((item) => item.category === track.category)
    : importedTracks;

  useEffect(() => {
    if (reducedMotion) return;
    const animation = Animated.parallel([
      Animated.timing(reveal, { toValue: 1, duration: 360, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.timing(rise, { toValue: 0, duration: 360, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
    ]);
    animation.start();
    return () => animation.stop();
  }, [reducedMotion, reveal, rise]);

  const close = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  const closePicker = () => {
    setPickerVisible(false);
    // A preview started inside the picker for another sound should not keep
    // playing behind a detail page that is showing something else.
    if (currentTrack && currentTrack.id !== track.id) stop();
  };

  const begin = () => {
    handoffRef.current = true;
    void playTrack(track, queue);
    router.push(`/player?id=${encodeURIComponent(track.id)}&minutes=${settings.defaultMinutes}`);
  };

  return (
    <SafeAreaView
      style={[
        styles.safe,
        // The web stack card grows with its content; pin the page to the window
        // so the single ScrollView below is the only thing that scrolls.
        Platform.OS === 'web' && viewportHeight > 0
          ? { height: viewportHeight, flexGrow: 0, flexShrink: 0, flexBasis: 'auto' }
          : null,
      ]}
      edges={['top', 'bottom']}
    >
      <SceneBackground track={track} />
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('musicDetail.backA11y')}
          onPress={close}
          hitSlop={8}
          style={({ pressed }) => [styles.back, pressed && styles.pressed]}
        >
          <ArrowLeft size={19} strokeWidth={1.5} color={colors.text} />
          <Text style={[styles.backLabel, { color: colors.text }]}>{t('musicDetail.sounds')}</Text>
        </Pressable>
        <Text style={[styles.brand, { color: colors.secondary }]}>STILL</Text>
        <IconButton
          icon={Heart}
          label={favorite ? t('common.favoriteRemove') : t('common.favoriteAdd')}
          onPress={() => toggleFavorite(track.id)}
          color={favorite ? colors.accentDark : colors.text}
          size={20}
        />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, desktop && styles.contentDesktop]}
        showsVerticalScrollIndicator={false}
        scrollEnabled={!pickerVisible}
      >
        <Animated.View style={[styles.sheet, desktop && styles.sheetDesktop, { opacity: reveal, transform: [{ translateY: rise }] }]}>
          <SurfaceCard tone="glass" radius="hero" padding={0}>
            <View style={[styles.sheetInner, desktop && styles.sheetInnerDesktop]}>
              <Text style={[styles.eyebrow, { color: colors.secondary }]}>
                {categoryLabel(track.category, t)} · {t('musicDetail.soundscape')}
              </Text>
              <Text style={[typography.heroTitle, desktop && styles.titleDesktop, { color: colors.text }]}>{trackTitle(track, t)}</Text>
              <Text style={[typography.body, styles.description, { color: colors.text }]}>
                {track.origin === 'local' ? t('import.personalLibrary') : trackDescription(track, t)}
              </Text>
              <View style={[styles.infoRow, { borderColor: colors.divider }]}>
                <View style={styles.infoItem}>
                  <Text style={[styles.infoLabel, { color: colors.secondary }]}>{t('musicDetail.duration')}</Text>
                  <Text style={[styles.infoValue, { color: colors.text }]}>{duration > 0 ? formatTime(duration) : '—'}</Text>
                </View>
                <View style={styles.infoItem}>
                  <Text style={[styles.infoLabel, { color: colors.secondary }]}>{t('musicDetail.sound')}</Text>
                  <Text style={[styles.infoValue, { color: colors.text }]}>{categoryLabel(track.category, t)}</Text>
                </View>
                <View style={styles.infoItem}>
                  <Text style={[styles.infoLabel, { color: colors.secondary }]}>{t('musicDetail.source')}</Text>
                  <Text style={[styles.infoValue, { color: colors.text }]}>
                    {track.origin === 'builtin' ? t('musicDetail.sourceBuiltIn') : t('musicDetail.sourceLocal')}
                  </Text>
                </View>
              </View>

              <QuietButton
                label={t('musicDetail.begin', { duration: formatMinutes(settings.defaultMinutes) })}
                icon={ArrowRight}
                onPress={begin}
                style={styles.begin}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('musicDetail.chooseAnotherA11y')}
                onPress={() => setPickerVisible(true)}
                style={({ pressed }) => [styles.another, pressed && styles.pressed]}
              >
                <Text style={[styles.anotherLabel, { color: colors.secondary }]}>{t('musicDetail.chooseAnother')}</Text>
              </Pressable>
            </View>
          </SurfaceCard>
        </Animated.View>
      </ScrollView>

      <MusicPickerModal
        visible={pickerVisible}
        onClose={closePicker}
        onSelectTrack={(next) => router.replace(`/music?id=${encodeURIComponent(next.id)}`)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, overflow: 'hidden' },
  header: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    zIndex: 2,
  },
  back: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 42, paddingRight: 8 },
  backLabel: { ...typography.auxiliary, letterSpacing: 0.2 },
  brand: { ...typography.eyebrow, letterSpacing: 4, opacity: 0.7 },
  pressed: { opacity: 0.62 },
  scroll: { flex: 1 },
  content: {
    flexGrow: 1,
    justifyContent: 'flex-end',
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
  },
  contentDesktop: { paddingHorizontal: 56, paddingBottom: 56 },
  sheet: { width: '100%', maxWidth: layout.readingWidth, alignSelf: 'center' },
  sheetDesktop: { alignSelf: 'flex-start' },
  sheetInner: { padding: 24 },
  sheetInnerDesktop: { padding: 32 },
  eyebrow: { ...typography.eyebrow, letterSpacing: 2.4, marginBottom: 14, opacity: 0.72 },
  titleDesktop: { fontSize: 54, lineHeight: 62, letterSpacing: -1.3 },
  description: { marginTop: 14, maxWidth: 460 },
  infoRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 28, marginTop: 22, paddingTop: 18, borderTopWidth: StyleSheet.hairlineWidth },
  infoItem: { minWidth: 72 },
  infoLabel: { ...typography.eyebrow, letterSpacing: 1.8 },
  infoValue: { ...typography.bodySmall, marginTop: 5 },
  begin: { alignSelf: 'flex-start', marginTop: spacing.lg },
  another: { alignSelf: 'flex-start', paddingVertical: 14, marginTop: 2 },
  anotherLabel: { ...typography.auxiliary, textDecorationLine: 'underline', opacity: 0.62 },
});
