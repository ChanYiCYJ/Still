import { router } from 'expo-router';
import { ArrowRight, Heart, Library, Search, X } from 'lucide-react-native';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Animated,
  Easing,
  KeyboardAvoidingView,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { fonts, radius } from '../constants/theme';
import { useAudio } from '../features/audio/AudioProvider';
import { builtInTracks } from '../features/audio/catalog';
import type { AudioCategory, AudioTrack } from '../features/audio/types';
import { useHasPlayerSession } from '../features/player/PlayerSessionProvider';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useTheme } from '../hooks/useTheme';
import { useViewportHeight, useViewportWidth } from '../hooks/useViewport';
import { categoryLabel, trackDescription, trackTitle, useTranslation } from '../i18n';
import { useStillStore } from '../store/useStillStore';
import { AudioRow } from './AudioRow';
import { ImportAudioButton } from './ImportAudioButton';
import { QuietButton } from './QuietButton';
import { WebAudioDropZone } from './WebAudioDropZone';

const groupOrder: AudioCategory[] = ['Nature', 'Noise', 'Ambience', 'Calm', 'Sleep', 'Focus', 'Breathing', 'My Music'];

export function MusicPickerModal({ visible, onClose, onSelectTrack }: {
  visible: boolean;
  onClose: () => void;
  onSelectTrack?: (track: AudioTrack) => void;
}) {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const audio = useAudio();
  // A session owns the single audio instance and its loop flag, so previews
  // stay hidden until the session ends (paused sessions included).
  const previewsLocked = useHasPlayerSession();
  const viewportWidth = useViewportWidth();
  const viewportHeight = useViewportHeight();
  const insets = useSafeAreaInsets();
  const reducedMotion = useReducedMotion();
  const desktop = Platform.OS === 'web' && viewportWidth >= 768;
  const importedTracks = useStillStore((state) => state.importedTracks);
  const favorites = useStillStore((state) => state.favorites);
  const [mounted, setMounted] = useState(visible);
  const [closing, setClosing] = useState(false);
  const [search, setSearch] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [opacity] = useState(() => new Animated.Value(reducedMotion ? 1 : 0));
  const [translation] = useState(() => new Animated.Value(0));

  const tracks = useMemo(() => {
    const query = search.trim().toLowerCase();
    return [...builtInTracks, ...importedTracks].filter((track) => {
      const favoriteMatch = !favoritesOnly || favorites.includes(track.id);
      const searchable = [
        track.title,
        track.description,
        track.category,
        track.author,
        track.fileName,
        track.origin === 'builtin'
          ? `${trackTitle(track, t)} ${trackDescription(track, t)} ${categoryLabel(track.category, t)} built in still`
          : 'my music local imported',
      ].filter(Boolean).join(' ').toLowerCase();
      return favoriteMatch && (!query || searchable.includes(query));
    });
  }, [search, favoritesOnly, favorites, importedTracks, t]);

  const libraryMeta = importedTracks.length
    ? t(importedTracks.length === 1 ? 'musicPicker.imported' : 'musicPicker.importedPlural', {
        count: importedTracks.length,
      })
    : null;

  // Browse by category until the visitor starts searching or filters.
  const groups = useMemo(() => {
    if (search.trim() || favoritesOnly) return null;
    return groupOrder
      .map((category) => ({ category, items: tracks.filter((track) => track.category === category) }))
      .filter((group) => group.items.length > 0);
  }, [tracks, search, favoritesOnly]);

  const isPreviewing = (track: AudioTrack) =>
    previewId === track.id && audio.currentTrack?.id === track.id && audio.status.playing;

  const previewTrack = (track: AudioTrack) => {
    if (previewsLocked) return;
    if (audio.currentTrack?.id === track.id) {
      audio.togglePlayback();
    } else {
      void audio.playTrack(track);
    }
    setPreviewId(track.id);
  };

  useEffect(() => {
    if (!visible) return;
    // Opening a Modal is an external visibility event, not derived render state.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true);
    opacity.setValue(reducedMotion ? 1 : 0);
    translation.setValue(reducedMotion ? 0 : desktop ? 8 : 28);
    if (reducedMotion) return;
    const animation = Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 240, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.timing(translation, { toValue: 0, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
    ]);
    animation.start();
    return () => animation.stop();
  }, [visible, reducedMotion, desktop, opacity, translation]);

  const requestClose = useCallback((afterClose?: () => void) => {
    if (closing) return;
    setClosing(true);
    const complete = () => {
      setMounted(false);
      setClosing(false);
      onClose();
      afterClose?.();
    };
    if (reducedMotion) {
      complete();
      return;
    }
    Animated.parallel([
      Animated.timing(opacity, { toValue: 0, duration: 190, easing: Easing.in(Easing.quad), useNativeDriver: true }),
      Animated.timing(translation, { toValue: desktop ? 6 : 22, duration: 190, easing: Easing.in(Easing.quad), useNativeDriver: true }),
    ]).start(({ finished }) => {
      if (finished) complete();
      else setClosing(false);
    });
  }, [closing, desktop, onClose, opacity, reducedMotion, translation]);

  useEffect(() => {
    if (!mounted || Platform.OS !== 'web' || typeof document === 'undefined') return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [mounted]);

  useEffect(() => {
    if (!mounted || Platform.OS !== 'web' || typeof window === 'undefined') return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') requestClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mounted, requestClose]);

  const panResponder = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponder: (_, gesture) => !desktop && gesture.dy > 5 && Math.abs(gesture.dy) > Math.abs(gesture.dx),
    onPanResponderMove: (_, gesture) => translation.setValue(Math.max(0, gesture.dy)),
    onPanResponderRelease: (_, gesture) => {
      if (gesture.dy > 90 || gesture.vy > 1) {
        requestClose();
      } else {
        Animated.timing(translation, { toValue: 0, duration: reducedMotion ? 0 : 180, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
      }
    },
    onPanResponderTerminate: () => {
      Animated.timing(translation, { toValue: 0, duration: reducedMotion ? 0 : 180, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
    },
  }), [desktop, reducedMotion, requestClose, translation]);

  const selectTrack = (track: AudioTrack) => {
    const openDetail = () => {
      if (onSelectTrack) {
        onSelectTrack(track);
        return;
      }
      router.push(`/music?id=${encodeURIComponent(track.id)}`);
    };
    requestClose(openDetail);
  };

  return (
    <>
      <Modal visible={mounted} transparent animationType="none" onRequestClose={() => requestClose()} accessibilityViewIsModal>
        <Animated.View
          style={[
            styles.modalRoot,
            // React Native Web renders the modal against the layout viewport,
            // which can sit underneath the collapsible browser toolbar. Pin the
            // sheet to the visual viewport so it stays fully reachable.
            Platform.OS === 'web' && viewportHeight > 0 ? { height: viewportHeight } : null,
            { opacity },
          ]}
        >
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={[styles.overlay, desktop && styles.desktopOverlay]}>
            <Pressable style={StyleSheet.absoluteFill} onPress={() => requestClose()} accessibilityLabel={t('musicPicker.close')} />
            <Animated.View
              style={[
                styles.dialog,
                desktop ? styles.desktopDialog : styles.mobileDialog,
                { backgroundColor: colors.background, paddingBottom: Math.max(insets.bottom, desktop ? 20 : 12), transform: [{ translateY: translation }] },
              ]}
            >
              {!desktop ? (
                <View {...panResponder.panHandlers} style={styles.grabberArea}>
                  <View style={[styles.grabber, { backgroundColor: colors.border }]} />
                </View>
              ) : null}
              <View style={styles.header}>
                <Text style={[styles.title, { color: colors.text }]}>{t('musicPicker.title')}</Text>
              </View>

              <View style={[styles.searchWrap, { backgroundColor: colors.surface, borderColor: searchFocused ? colors.accentDark : colors.border }]}>
                <Search size={16} strokeWidth={1.6} color={colors.secondary} />
                <TextInput
                  value={search}
                  onChangeText={setSearch}
                  placeholder={t('musicPicker.searchPlaceholder')}
                  placeholderTextColor={colors.secondary}
                  onFocus={() => setSearchFocused(true)}
                  onBlur={() => setSearchFocused(false)}
                  autoCapitalize="none"
                  autoCorrect={false}
                  accessibilityLabel={t('musicPicker.searchA11y')}
                  style={[styles.searchInput, { color: colors.text }]}
                />
                {search ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t('musicPicker.clearSearch')}
                    hitSlop={10}
                    onPress={() => setSearch('')}
                    style={({ pressed }) => [styles.clearButton, pressed && styles.pressedSoft]}
                  >
                    <X size={14} strokeWidth={1.8} color={colors.secondary} />
                  </Pressable>
                ) : null}
              </View>
              <View style={styles.filterRow}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: favoritesOnly }}
                  onPress={() => setFavoritesOnly((value) => !value)}
                  style={[styles.favoriteFilter, { backgroundColor: favoritesOnly ? colors.sand : colors.surface }]}
                >
                  <Heart size={14} color={favoritesOnly ? colors.accentDark : colors.secondary} fill={favoritesOnly ? colors.accentDark : 'transparent'} />
                  <Text style={[styles.filterText, { color: colors.text }]}>{t('musicPicker.favorites')}</Text>
                </Pressable>
                <Text style={[styles.resultCount, { color: colors.secondary }]}>
                  {tracks.length} {t(tracks.length === 1 ? 'common.sound' : 'common.sounds')}
                </Text>
              </View>

              <ScrollView
                style={styles.body}
                contentContainerStyle={styles.bodyContent}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode="on-drag"
                nestedScrollEnabled
              >
                <View>
                  {groups
                    ? groups.map((group) => (
                        <View key={group.category} style={styles.groupSection}>
                          <View style={styles.groupHeader}>
                            <Text style={[styles.groupTitle, { color: colors.secondary }]}>{categoryLabel(group.category, t)}</Text>
                            <View style={[styles.groupLine, { backgroundColor: colors.border }]} />
                            <Text style={[styles.groupCount, { color: colors.secondary }]}>{group.items.length}</Text>
                          </View>
                          {group.items.map((track) => (
                            <AudioRow
                              key={track.id}
                              track={track}
                              showCategory={false}
                              onPress={() => selectTrack(track)}
                              onPreview={previewsLocked ? undefined : () => previewTrack(track)}
                              previewing={isPreviewing(track)}
                            />
                          ))}
                        </View>
                      ))
                    : tracks.map((track) => (
                        <AudioRow
                          key={track.id}
                          track={track}
                          onPress={() => selectTrack(track)}
                          onPreview={previewsLocked ? undefined : () => previewTrack(track)}
                          previewing={isPreviewing(track)}
                        />
                      ))}
                  {!tracks.length ? (
                    <Text style={[styles.empty, { color: colors.secondary }]}>
                      {favoritesOnly && !search ? t('musicPicker.emptyFavorites') : t('musicPicker.emptySearch')}
                    </Text>
                  ) : null}
                </View>

                <View style={[styles.libraryEntry, { borderColor: colors.border }]}>
                  <View style={styles.libraryHeading}>
                    <View style={styles.libraryCopy}>
                      <View style={styles.libraryIcon}>
                        <Library size={20} strokeWidth={1.4} color={colors.accentDark} />
                      </View>
                      <View style={styles.libraryText}>
                        <Text style={[styles.libraryTitle, { color: colors.text }]}>{t('musicPicker.myAudioLibrary')}</Text>
                        {libraryMeta ? (
                          <Text style={[styles.libraryDescription, { color: colors.secondary }]}>{libraryMeta}</Text>
                        ) : null}
                      </View>
                    </View>
                    <QuietButton label={t('musicPicker.openLibrary')} variant="text" icon={ArrowRight} onPress={() => requestClose(() => router.push('/library'))} />
                  </View>
                  <View style={styles.importActions}>
                    <ImportAudioButton label={t('musicPicker.addAudio')} />
                  </View>
                  <WebAudioDropZone />
                </View>
              </ScrollView>
            </Animated.View>
          </KeyboardAvoidingView>
        </Animated.View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  modalRoot: { flex: 1 },
  overlay: { flex: 1, backgroundColor: '#00000048', justifyContent: 'flex-end', paddingHorizontal: 14 },
  desktopOverlay: { alignItems: 'center', justifyContent: 'center', padding: 32 },
  dialog: { width: '100%', overflow: 'hidden' },
  desktopDialog: { maxWidth: 640, maxHeight: '88%', borderRadius: radius.lg, paddingHorizontal: 26 },
  mobileDialog: { maxHeight: '92%', borderRadius: radius.lg, paddingHorizontal: 20, marginBottom: 8 },
  grabberArea: { height: 30, alignItems: 'center', justifyContent: 'center' },
  grabber: { width: 38, height: 4, borderRadius: 2 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingTop: 16, paddingBottom: 18 },
  title: { fontFamily: fonts.semibold, fontSize: 27, letterSpacing: -0.6 },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    height: 42,
    maxWidth: 420,
    borderRadius: radius.pill,
    borderWidth: 1,
    paddingHorizontal: 14,
  },
  searchInput: { flex: 1, minWidth: 0, fontFamily: fonts.regular, fontSize: 13.5, paddingVertical: 0, outlineWidth: 0 },
  clearButton: { width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  pressedSoft: { opacity: 0.55 },
  filterRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 14, marginBottom: 8 },
  favoriteFilter: { minHeight: 36, borderRadius: radius.pill, paddingHorizontal: 13, flexDirection: 'row', alignItems: 'center', gap: 7 },
  filterText: { fontFamily: fonts.medium, fontSize: 12 },
  resultCount: { fontFamily: fonts.regular, fontSize: 11 },
  groupSection: { marginBottom: 10 },
  groupHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 16, marginBottom: 2 },
  groupTitle: { fontFamily: fonts.bold, fontSize: 10.5, letterSpacing: 1.6, textTransform: 'uppercase' },
  groupLine: { flex: 1, height: StyleSheet.hairlineWidth },
  groupCount: { fontFamily: fonts.medium, fontSize: 10.5, fontVariant: ['tabular-nums'] },
  body: { flexShrink: 1 },
  bodyContent: { paddingBottom: 12 },
  empty: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 20, paddingVertical: 28 },
  libraryEntry: { borderTopWidth: 1, borderBottomWidth: 1, paddingVertical: 22, marginTop: 16, gap: 16 },
  libraryHeading: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  libraryCopy: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1, minWidth: 160 },
  libraryIcon: { width: 20, height: 20, flexShrink: 0, alignItems: 'center', justifyContent: 'center' },
  libraryText: { flex: 1, minWidth: 0, justifyContent: 'center' },
  libraryTitle: { fontFamily: fonts.semibold, fontSize: 19, lineHeight: 26, letterSpacing: -0.2 },
  libraryDescription: { fontFamily: fonts.regular, fontSize: 11, lineHeight: 18, marginTop: 4 },
  importActions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start', gap: 8 },
});
