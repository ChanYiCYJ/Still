import { Image } from 'expo-image';
import { router, usePathname } from 'expo-router';
import { ChevronDown, Clock3, Square } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { fonts, palette } from '../../constants/theme';
import { backgroundSources } from '../background/sources';
import { backgroundThemeForTrack } from '../background/theme';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useViewportHeight, useViewportWidth } from '../../hooks/useViewport';
import { trackTitle, useTranslation } from '../../i18n';
import { useStillStore } from '../../store/useStillStore';
import { formatTime } from '../../utils/format';
import { BreathHalo } from './BreathHalo';
import { usePlayerCommands, usePlayerSession } from './PlayerSessionProvider';
import { subtitleKeyForTrack } from './subtitles';

const ink = palette.forest;

/**
 * The full-screen immersive player. It is an overlay above the navigator, so
 * minimizing never unmounts the audio or the session — it only fades this
 * layer away and reveals the page with its docked mini player.
 */
export function PlayerOverlay() {
  const { t } = useTranslation();
  const pathname = usePathname();
  const reducedMotion = useReducedMotion();
  const width = useViewportWidth();
  const height = useViewportHeight();
  const settings = useStillStore((state) => state.settings);
  const { session, track, viewMode, running, remainingSeconds, error } = usePlayerSession();
  const { minimize, togglePlayback, stopSession } = usePlayerCommands();

  const open = Boolean(session && viewMode === 'expanded');
  const [fade] = useState(() => new Animated.Value(0));
  const leavingRef = useRef(false);
  const hadSessionRef = useRef(false);

  useEffect(() => {
    if (!open) return;
    if (reducedMotion) {
      fade.setValue(1);
      return;
    }
    fade.setValue(0);
    const entrance = Animated.timing(fade, {
      toValue: 1,
      duration: 240,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    entrance.start();
    return () => entrance.stop();
  }, [fade, open, reducedMotion]);

  // A session that ends on its own also has to land back on Home.
  useEffect(() => {
    if (session) {
      hadSessionRef.current = true;
      return;
    }
    if (!hadSessionRef.current) return;
    hadSessionRef.current = false;
    if (pathname !== '/') router.replace('/');
  }, [pathname, session]);

  const closeThen = (after: () => void) => {
    if (leavingRef.current) return;
    leavingRef.current = true;
    const finish = () => {
      leavingRef.current = false;
      after();
    };
    if (reducedMotion) {
      finish();
      return;
    }
    Animated.timing(fade, {
      toValue: 0,
      duration: 200,
      easing: Easing.in(Easing.cubic),
      useNativeDriver: true,
    }).start(finish);
  };

  const handleMinimize = () => closeThen(() => {
    minimize();
    if (pathname !== '/') router.replace('/');
  });

  const handleStop = () => closeThen(() => {
    stopSession();
    if (pathname !== '/') router.replace('/');
  });

  if (!open) return null;

  const title = track ? trackTitle(track, t) : '';
  const subtitle = t(subtitleKeyForTrack(track));
  const w = width || 390;
  const h = height || 780;
  const haloSize = Math.round(Math.max(230, Math.min(340, Math.min(w * 0.78, h * 0.4))));
  const titleSize = h < 640 ? 26 : h < 800 ? 30 : 34;
  const scale = fade.interpolate({ inputRange: [0, 1], outputRange: [0.985, 1] });

  return (
    <Animated.View
      pointerEvents="auto"
      style={[StyleSheet.absoluteFill, styles.layer, { opacity: fade, transform: [{ scale }] }]}
    >
      <View style={StyleSheet.absoluteFill}>
        {track ? (
          <Image
            source={backgroundSources[backgroundThemeForTrack(track)]}
            placeholder={backgroundSources.default}
            alt=""
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            contentPosition="center"
            cachePolicy="memory-disk"
            transition={reducedMotion ? 0 : 320}
          />
        ) : null}
        <View style={[StyleSheet.absoluteFill, styles.wash]} />
      </View>

      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('player.minimize')}
            onPress={handleMinimize}
            hitSlop={8}
            style={({ pressed }) => [styles.roundButton, pressed && styles.pressed]}
          >
            <ChevronDown size={20} strokeWidth={1.6} color={ink} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('player.stop')}
            onPress={handleStop}
            hitSlop={8}
            style={({ pressed }) => [styles.roundButton, pressed && styles.pressed]}
          >
            <Square size={12} strokeWidth={2} color={ink} fill={ink} />
          </Pressable>
        </View>

        <View style={styles.content}>
          <View style={[styles.titleBlock, { marginBottom: Math.round(haloSize * 0.12) }]}>
            <Text numberOfLines={1} style={[styles.title, { fontSize: titleSize, lineHeight: Math.round(titleSize * 1.24) }]}>
              {title}
            </Text>
            <Text numberOfLines={2} style={styles.subtitle}>{subtitle}</Text>
          </View>

          <BreathHalo
            pattern={settings.breathing}
            running={running}
            size={haloSize}
            label={running ? t('player.pauseSession') : t('player.resumeSession')}
            onToggle={togglePlayback}
          />

          <View
            accessible
            accessibilityLabel={t('player.remainingA11y', { time: formatTime(remainingSeconds) })}
            style={[styles.pill, { marginTop: Math.round(haloSize * 0.12) }]}
          >
            <Clock3 size={13} strokeWidth={1.6} color={palette.sageDeep} />
            <Text style={styles.pillText}>{formatTime(remainingSeconds)}</Text>
          </View>

          {error ? <Text numberOfLines={2} style={styles.error}>{error}</Text> : null}
        </View>
      </SafeAreaView>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  layer: { zIndex: 20, backgroundColor: palette.background },
  wash: { backgroundColor: 'rgba(247, 246, 242, 0.66)' },
  safe: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  roundButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(250, 249, 245, 0.62)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(36, 59, 50, 0.12)',
  },
  pressed: { opacity: 0.6 },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    paddingBottom: 24,
  },
  titleBlock: { alignItems: 'center', paddingHorizontal: 8 },
  title: {
    fontFamily: fonts.semibold,
    color: ink,
    letterSpacing: -0.6,
    textAlign: 'center',
  },
  subtitle: {
    marginTop: 10,
    fontFamily: fonts.medium,
    fontSize: 13,
    lineHeight: 20,
    letterSpacing: 0.2,
    color: 'rgba(36, 59, 50, 0.62)',
    textAlign: 'center',
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    minHeight: 38,
    paddingHorizontal: 16,
    borderRadius: 999,
    backgroundColor: 'rgba(250, 249, 245, 0.58)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(36, 59, 50, 0.1)',
  },
  pillText: {
    fontFamily: fonts.medium,
    fontSize: 13.5,
    letterSpacing: 0.3,
    color: ink,
    fontVariant: ['tabular-nums'],
  },
  error: {
    marginTop: 16,
    maxWidth: 320,
    fontFamily: fonts.regular,
    fontSize: 11.5,
    lineHeight: 18,
    textAlign: 'center',
    color: palette.danger,
  },
});
