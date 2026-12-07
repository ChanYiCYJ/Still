import { router, useLocalSearchParams, usePreventRemove } from 'expo-router';
import Head from 'expo-router/head';
import { Clock3, Pause, Play, Repeat2, RotateCcw, SkipBack, SkipForward, SlidersHorizontal, X } from 'lucide-react-native';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { IconButton } from '../components/IconButton';
import { BrandMark } from '../components/BrandMark';
import { QuietButton } from '../components/QuietButton';
import { QuietModal } from '../components/QuietModal';
import { QuietSlider } from '../components/QuietSlider';
import { fonts, palette, playerColors, radius, typography } from '../constants/theme';
import { useAudio } from '../features/audio/AudioProvider';
import { builtInTracks } from '../features/audio/catalog';
import { BreathCircle } from '../features/breathing/BreathCircle';
import { useMeditationRecorder } from '../features/calendar/useMeditationRecorder';
import type { RecorderContent } from '../features/calendar/types';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useViewportHeight } from '../hooks/useViewport';
import { categoryLabel, trackTitle, useTranslation } from '../i18n';
import { useStillStore, type BreathingPattern } from '../store/useStillStore';
import { formatTime } from '../utils/format';

const colors = playerColors;

type BreathPreset = 'natural' | 'gentle' | 'balanced' | 'custom';

const breathPresets: { key: Exclude<BreathPreset, 'custom'>; labelKey: string; noteKey: string }[] = [
  { key: 'natural', labelKey: 'player.presetNatural', noteKey: 'player.presetNaturalNote' },
  { key: 'gentle', labelKey: 'player.presetGentle', noteKey: 'player.presetGentleNote' },
  { key: 'balanced', labelKey: 'player.presetBalanced', noteKey: 'player.presetBalancedNote' },
];

function presetFor(pattern: BreathingPattern): BreathPreset {
  if (pattern.inhale === 4 && pattern.hold === 0 && pattern.exhale === 6) return 'gentle';
  if (pattern.inhale === 4 && pattern.hold === 0 && pattern.exhale === 4) return 'balanced';
  return 'custom';
}

export default function PlayerScreen() {
  const params = useLocalSearchParams<{ id?: string; mode?: 'audio' | 'free' | 'breathing'; minutes?: string }>();
  const importedTracks = useStillStore((state) => state.importedTracks);
  const settings = useStillStore((state) => state.settings);
  const updateBreathing = useStillStore((state) => state.updateBreathing);
  const { t } = useTranslation();
  const reducedMotion = useReducedMotion();
  const viewportHeight = useViewportHeight();
  // Zero means "not measured yet" (static export / prerender): default to the
  // compact mobile layout so the server markup matches the first client render.
  const tiny = viewportHeight < 620;
  const compact = viewportHeight < 780;
  const breathSize = tiny ? 122 : compact ? 210 : 270;
  const { currentTrack, status, error, sleepTimerSeconds, playTrack, togglePlayback, stop, seekTo, next, previous, toggleLoop, setSleepTimer } = useAudio();
  const mode = params.id ? 'audio' : params.mode === 'breathing' ? 'breathing' : 'free';
  const sessionSeconds = Math.max(60, Math.round((Number(params.minutes) || settings.defaultMinutes) * 60));
  const routeKey = `${params.id ?? mode}-${sessionSeconds}`;
  const track = useMemo(
    () => [...builtInTracks, ...importedTracks].find((item) => item.id === params.id) ?? null,
    [params.id, importedTracks],
  );
  const queue = useMemo(() => {
    if (!track) return [];
    return track.origin === 'builtin'
      ? builtInTracks.filter((item) => item.category === track.category)
      : importedTracks;
  }, [track, importedTracks]);
  const requestedTrack = useRef<string | null>(null);
  const [remaining, setRemaining] = useState(sessionSeconds);
  const remainingRef = useRef(sessionSeconds);
  const [running, setRunning] = useState(true);
  const [complete, setComplete] = useState(false);
  const [showTimer, setShowTimer] = useState(false);
  const [showBreathing, setShowBreathing] = useState(false);
  const [showEndConfirmation, setShowEndConfirmation] = useState(false);
  const [leaveAllowed, setLeaveAllowed] = useState(false);
  const [breathPreset, setBreathPreset] = useState<BreathPreset>(() => presetFor(settings.breathing));
  const endingRef = useRef(false);
  const [glow] = useState(() => new Animated.Value(0));
  const audible = currentTrack ?? track;
  const title = mode === 'audio'
    ? (audible ? trackTitle(audible, t) : t('player.quietMoment'))
    : mode === 'breathing'
      ? t('player.breathingSpace')
      : t('player.freeMeditation');
  const subtitle = mode === 'audio'
    ? (audible ? categoryLabel(audible.category, t) : 'Still')
    : mode === 'breathing'
      ? t('player.subtitleBreathing')
      : t('player.subtitleFree');
  const recordingContent = useMemo<RecorderContent>(() => {
    if (mode === 'free') return { key: `free-${routeKey}`, title: 'Free meditation', source: 'free' };
    if (mode === 'breathing') return { key: `breathing-${routeKey}`, title: 'Breathing space', source: 'breathing' };
    const audibleTrack = currentTrack ?? track;
    return {
      key: `audio-${audibleTrack?.id ?? routeKey}`,
      title: audibleTrack?.title ?? 'A quiet moment',
      source: audibleTrack?.origin === 'local' ? 'local' : 'builtin',
    };
  }, [mode, routeKey, currentTrack, track]);
  const recordingActive = running && !complete && !error && (
    mode !== 'audio' || Boolean(track && currentTrack && status.playing)
  );
  const finishRecording = useMeditationRecorder(recordingContent, recordingActive);
  const webGuardRef = useRef(false);
  const completeRef = useRef(false);

  useEffect(() => {
    completeRef.current = complete;
  }, [complete]);

  const navigateHome = useCallback(() => {
    if (Platform.OS !== 'web' || !webGuardRef.current || typeof window === 'undefined') {
      router.replace('/');
      return;
    }
    // Drop the guard entry before replacing so Home is not left in front of an
    // ended Player entry in the browser history.
    webGuardRef.current = false;
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      window.removeEventListener('popstate', finish);
      router.replace('/');
    };
    window.addEventListener('popstate', finish);
    window.history.back();
    window.setTimeout(finish, 220);
  }, []);

  // There is no back control in the Player: native back intents (Android
  // hardware back, iOS gestures) go through the end-session confirmation.
  usePreventRemove(Platform.OS !== 'web' && !complete && !leaveAllowed, () => {
    if (!endingRef.current) setShowEndConfirmation(true);
  });

  // On web, keep one same-URL guard entry so browser back asks to end the
  // session instead of silently leaving it. The guard is replaced on exit and
  // never accumulates additional entries.
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const playerUrl = window.location.href;
    const guardState = { ...(window.history.state ?? {}), stillPlayerGuard: true };
    window.history.pushState(guardState, '', playerUrl);
    webGuardRef.current = true;
    const onPopState = () => {
      if (!webGuardRef.current || endingRef.current) return;
      if (completeRef.current) {
        navigateHome();
        return;
      }
      window.history.pushState(guardState, '', playerUrl);
      setShowEndConfirmation(true);
    };
    window.addEventListener('popstate', onPopState);
    return () => {
      webGuardRef.current = false;
      window.removeEventListener('popstate', onPopState);
    };
  }, [navigateHome]);

  useEffect(() => {
    if (!leaveAllowed) return;
    navigateHome();
  }, [leaveAllowed, navigateHome]);

  useEffect(() => {
    if (!track || leaveAllowed || complete) return;
    if (currentTrack?.id === track.id || requestedTrack.current === track.id) return;
    requestedTrack.current = track.id;
    void playTrack(track, queue);
  }, [track, currentTrack?.id, playTrack, queue, leaveAllowed, complete]);

  const finish = useCallback(() => {
    finishRecording();
    setRunning(false);
    setComplete(true);
    stop();
  }, [finishRecording, stop]);

  useEffect(() => {
    remainingRef.current = sessionSeconds;
    // Route changes intentionally begin a fresh session.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setRemaining(sessionSeconds);
    setComplete(false);
    setRunning(true);
    setLeaveAllowed(false);
    endingRef.current = false;
  }, [routeKey, sessionSeconds]);

  useEffect(() => {
    if (!running || complete) return;
    const endsAt = Date.now() + remainingRef.current * 1000;
    const tick = () => {
      const next = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
      remainingRef.current = next;
      setRemaining(next);
      if (next <= 0) finish();
    };
    const interval = setInterval(tick, 500);
    return () => clearInterval(interval);
  }, [running, complete, finish]);

  useEffect(() => {
    if (reducedMotion) {
      glow.setValue(0.35);
      return;
    }
    const animation = Animated.loop(Animated.sequence([
      Animated.timing(glow, { toValue: 1, duration: 9000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(glow, { toValue: 0, duration: 9000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ]));
    animation.start();
    return () => animation.stop();
  }, [glow, reducedMotion]);

  const confirmEnd = () => {
    if (endingRef.current) return;
    endingRef.current = true;
    finishRecording();
    setRunning(false);
    setShowEndConfirmation(false);
    stop();
    setLeaveAllowed(true);
  };

  const toggle = () => {
    if (mode === 'audio') togglePlayback();
    setRunning((value) => error ? true : !value);
  };

  const restart = () => {
    remainingRef.current = sessionSeconds;
    setRemaining(sessionSeconds);
    setComplete(false);
    setRunning(true);
    if (track) {
      requestedTrack.current = track.id;
      void playTrack(track, queue);
    }
  };

  const choosePreset = (preset: Exclude<BreathPreset, 'custom'>) => {
    setBreathPreset(preset);
    if (preset === 'gentle') updateBreathing({ inhale: 4, hold: 0, exhale: 6 });
    if (preset === 'balanced') updateBreathing({ inhale: 4, hold: 0, exhale: 4 });
  };

  const elapsed = sessionSeconds - remaining;
  const audioDuration = status.duration || track?.duration || 0;

  return (
    <SafeAreaView
      style={[
        styles.safe,
        // Keep the immersive page pinned to the window on web; the stack card
        // would otherwise grow and introduce a document-level scrollbar.
        Platform.OS === 'web' && viewportHeight > 0
          ? { height: viewportHeight, flexGrow: 0, flexShrink: 0, flexBasis: 'auto' }
          : null,
      ]}
      edges={['top', 'bottom']}
    >
      <Head><title>{t('home.pageTitle')}</title></Head>
      <Animated.View pointerEvents="none" style={[styles.glow, {
        opacity: glow.interpolate({ inputRange: [0, 1], outputRange: [0.25, 0.55] }),
        transform: [{ scale: glow.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1.12] }) }],
      }]} />
      <View style={[styles.header, tiny ? styles.headerTiny : compact ? styles.headerCompact : null]}>
        <View style={styles.headerSpacer} />
        <View pointerEvents="none" style={styles.headerLabelWrap}>
          <BrandMark size={14} color={colors.secondary} />
          <Text style={styles.headerLabel}>STILL</Text>
        </View>
        <View style={styles.headerActions}>
          <IconButton
            icon={X}
            label={t('player.endSession')}
            onPress={() => complete ? navigateHome() : setShowEndConfirmation(true)}
            color={colors.text}
          />
        </View>
      </View>

      {complete ? (
        <View style={styles.complete}>
          <View style={styles.completeMark}><View style={styles.completeInner} /></View>
          <Text style={styles.completeTitle}>{t('player.completeTitle')}</Text>
          <Text style={styles.completeCopy}>{t('player.completeCopy', { time: formatTime(sessionSeconds) })}</Text>
          <QuietButton label={t('player.returnHome')} variant="inverse" onPress={() => { stop(); navigateHome(); }} style={styles.completeButton} />
          <Pressable onPress={restart} style={styles.again}><RotateCcw size={15} color={colors.secondary} /><Text style={styles.againText}>{t('player.beginAgain')}</Text></Pressable>
        </View>
      ) : (
        <View style={[styles.content, tiny ? styles.contentTiny : compact ? styles.contentCompact : null]}>
          <View style={[styles.titleBlock, tiny ? styles.titleBlockTiny : compact ? styles.titleBlockCompact : null]}>
            <Text numberOfLines={1} style={[styles.title, tiny ? styles.titleTiny : compact ? styles.titleCompact : null]}>{title}</Text>
            <Text style={[styles.subtitle, tiny ? styles.subtitleTiny : compact ? styles.subtitleCompact : null]}>{subtitle}</Text>
          </View>

          <BreathCircle
            pattern={settings.breathing}
            running={running && !error}
            size={breathSize}
            guided={breathPreset !== 'natural'}
            showLabels
          />

          <View style={[styles.sessionTime, tiny ? styles.sessionTimeTiny : compact ? styles.sessionTimeCompact : null]}>
            <Text style={[styles.time, tiny ? styles.timeTiny : compact ? styles.timeCompact : null]}>{formatTime(remaining)}</Text>
            <Text style={[styles.timeLabel, tiny ? styles.timeLabelTiny : compact ? styles.timeLabelCompact : null]}>{t('player.remaining')}</Text>
          </View>

          {mode === 'audio' ? (
            <View style={[styles.audioProgress, tiny ? styles.audioProgressTiny : compact ? styles.audioProgressCompact : null]}>
              <QuietSlider
                value={status.currentTime}
                maximumValue={Math.max(1, audioDuration)}
                onValueChange={(value) => void seekTo(value)}
                color={colors.accent}
                trackColor={colors.line}
                accessibilityLabel={t('player.audioProgress')}
              />
              <View style={styles.progressLabels}>
                <Text style={styles.progressText}>{formatTime(status.currentTime)}</Text>
                <Text style={styles.progressText}>{formatTime(audioDuration)}</Text>
              </View>
            </View>
          ) : (
            <View style={[styles.sessionProgress, tiny ? styles.sessionProgressTiny : compact ? styles.sessionProgressCompact : null]}><View style={[styles.sessionProgressFill, { width: `${Math.min(100, elapsed / sessionSeconds * 100)}%` }]} /></View>
          )}

          {error ? <Text numberOfLines={2} style={[styles.error, tiny ? styles.errorTiny : compact ? styles.errorCompact : null]}>{error}</Text> : null}

          <View style={[styles.controls, tiny ? styles.controlsTiny : compact ? styles.controlsCompact : null]}>
            <View style={styles.transport}>
              {mode === 'audio' ? <IconButton icon={SkipBack} label={t('player.previousSound')} onPress={previous} color={colors.secondary} /> : null}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={running && !error ? t('player.pauseSession') : t('player.resumeSession')}
                onPress={toggle}
                style={[styles.playButton, tiny ? styles.playButtonTiny : compact ? styles.playButtonCompact : null]}
              >
                {(running && !error)
                  ? <Pause size={tiny ? 21 : compact ? 23 : 25} color={colors.background} fill={colors.background} />
                  : <Play size={tiny ? 21 : compact ? 23 : 25} color={colors.background} fill={colors.background} style={styles.playIcon} />}
              </Pressable>
              {mode === 'audio' ? <IconButton icon={SkipForward} label={t('player.nextSound')} onPress={next} color={colors.secondary} /> : null}
            </View>
            {mode === 'audio' && !tiny ? <IconButton icon={Repeat2} label={settings.loop ? t('player.loopDisable') : t('player.loopEnable')} onPress={toggleLoop} color={settings.loop ? colors.text : colors.secondary} size={17} style={compact ? styles.loopButtonCompact : styles.loopButton} /> : null}
          </View>

          <View style={[styles.bottomControls, tiny ? styles.bottomControlsTiny : compact ? styles.bottomControlsCompact : null]}>
            {tiny && mode === 'audio' ? (
              <IconButton
                icon={Repeat2}
                label={settings.loop ? t('player.loopDisable') : t('player.loopEnable')}
                onPress={toggleLoop}
                color={settings.loop ? colors.text : colors.secondary}
                size={15}
                style={styles.auxButtonTiny}
              />
            ) : null}
            <IconButton
              icon={SlidersHorizontal}
              label={t('player.breathingSettings')}
              onPress={() => setShowBreathing(true)}
              color={colors.secondary}
              size={17}
              style={tiny ? styles.auxButtonTiny : compact ? styles.auxButtonCompact : undefined}
            />
            <Text numberOfLines={1} style={[styles.timerText, { flex: 1, textAlign: 'center' }, tiny ? styles.timerTextTiny : null]}>
              {sleepTimerSeconds ? t('player.sleepTimerActive', { time: formatTime(sleepTimerSeconds) }) : mode === 'audio' ? t('player.inStillness', { time: formatTime(elapsed) }) : t('player.moveAtOwnPace')}
            </Text>
            <IconButton
              icon={Clock3}
              label={t('player.sleepTimer')}
              onPress={() => setShowTimer(true)}
              color={sleepTimerSeconds ? colors.text : colors.secondary}
              size={17}
              style={tiny ? styles.auxButtonTiny : compact ? styles.auxButtonCompact : undefined}
            />
          </View>
        </View>
      )}

      <QuietModal visible={showEndConfirmation} onClose={() => setShowEndConfirmation(false)} title={t('player.endConfirmTitle')}>
        <Text style={styles.modalNote}>{t('player.endConfirmNote')}</Text>
        <View style={styles.endActions}>
          <QuietButton label={t('player.continueMeditation')} onPress={() => setShowEndConfirmation(false)} />
          <QuietButton label={t('player.endSession')} variant="text" onPress={confirmEnd} />
        </View>
      </QuietModal>

      <QuietModal visible={showTimer} onClose={() => setShowTimer(false)} title={t('player.sleepTimerTitle')}>
        <Text style={styles.modalNote}>{t('player.sleepTimerNote')}</Text>
        <View style={styles.timerChoices}>
          {[null, 5, 10, 20, 30, 60].map((minutes) => (
            <Pressable key={String(minutes)} onPress={() => { setSleepTimer(minutes); setShowTimer(false); }} style={styles.timerChoice}>
              <Text style={styles.timerChoiceText}>{minutes ? t('player.minutesCount', { minutes }) : t('player.off')}</Text>
            </Pressable>
          ))}
        </View>
      </QuietModal>

      <QuietModal visible={showBreathing} onClose={() => setShowBreathing(false)} title={t('player.breathingTitle')}>
        <Text style={styles.modalNote}>{t('player.breathingNote')}</Text>
        <View style={styles.presetRow}>
          {breathPresets.map((preset) => {
            const active = breathPreset === preset.key;
            const label = t(preset.labelKey);
            const note = t(preset.noteKey);
            return (
              <Pressable
                key={preset.key}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                accessibilityLabel={t('player.presetA11y', { name: label, note })}
                onPress={() => choosePreset(preset.key)}
                style={[
                  styles.presetChip,
                  { backgroundColor: active ? palette.sage : palette.warmCard },
                  active ? { borderColor: palette.sageDeep } : null,
                ]}
              >
                <Text style={[styles.presetName, { color: palette.text }, active ? styles.presetNameActive : null]}>{label}</Text>
                <Text style={[styles.presetNote, { color: active ? 'rgba(41, 43, 40, 0.66)' : palette.secondaryText }]}>{note}</Text>
              </Pressable>
            );
          })}
        </View>
        <BreathSetting label={t('player.inhale')} value={settings.breathing.inhale} minimum={2} maximum={10} onChange={(inhale) => { setBreathPreset('custom'); updateBreathing({ inhale }); }} />
        <BreathSetting label={t('player.hold')} value={settings.breathing.hold} minimum={0} maximum={10} onChange={(hold) => { setBreathPreset('custom'); updateBreathing({ hold }); }} />
        <BreathSetting label={t('player.exhale')} value={settings.breathing.exhale} minimum={2} maximum={12} onChange={(exhale) => { setBreathPreset('custom'); updateBreathing({ exhale }); }} />
        <QuietButton label={t('common.done')} onPress={() => setShowBreathing(false)} style={styles.doneButton} />
      </QuietModal>
    </SafeAreaView>
  );
}

function BreathSetting({ label, value, minimum, maximum, onChange }: { label: string; value: number; minimum: number; maximum: number; onChange: (value: number) => void }) {
  const { t } = useTranslation();
  return (
    <View style={styles.breathSetting}>
      <View style={styles.breathLabels}><Text style={styles.breathLabel}>{label}</Text><Text style={styles.breathValue}>{t('player.secondsValue', { value })}</Text></View>
      <QuietSlider value={value} minimumValue={minimum} maximumValue={maximum} step={1} onValueChange={onChange} color={palette.sageDeep} trackColor={palette.divider} accessibilityLabel={t('player.secondsA11y', { label })} />
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background, overflow: 'hidden' },
  glow: { position: 'absolute', width: 520, height: 520, borderRadius: 260, backgroundColor: colors.glow, top: '12%', alignSelf: 'center' },
  header: { minHeight: 64, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14, zIndex: 2 },
  headerCompact: { minHeight: 56, paddingHorizontal: 12 },
  headerTiny: { minHeight: 46, paddingHorizontal: 10 },
  headerSpacer: { width: 42, height: 42 },
  headerLabelWrap: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7 },
  headerLabel: { color: colors.secondary, fontFamily: fonts.bold, fontSize: 10, letterSpacing: 4 },
  headerActions: { flexDirection: 'row' },
  content: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24, paddingTop: 12, paddingBottom: 30 },
  contentCompact: { paddingHorizontal: 20, paddingTop: 6, paddingBottom: 16 },
  contentTiny: { paddingHorizontal: 18, paddingTop: 2, paddingBottom: 8 },
  titleBlock: { alignItems: 'center', marginBottom: 14 },
  titleBlockCompact: { marginBottom: 8 },
  titleBlockTiny: { marginBottom: 4 },
  title: { color: colors.text, fontFamily: fonts.semibold, fontSize: 30, lineHeight: 39, letterSpacing: -0.7, textAlign: 'center' },
  titleCompact: { fontSize: 26, lineHeight: 33 },
  titleTiny: { fontSize: 21, lineHeight: 27 },
  subtitle: { color: colors.secondary, fontFamily: fonts.medium, fontSize: 12, marginTop: 7, textAlign: 'center' },
  subtitleCompact: { fontSize: 11, marginTop: 5 },
  subtitleTiny: { fontSize: 10, marginTop: 3 },
  sessionTime: { alignItems: 'center', marginTop: 10 },
  sessionTimeCompact: { marginTop: 6 },
  sessionTimeTiny: { marginTop: 2 },
  time: { ...typography.numeric, color: colors.text, fontSize: 34, letterSpacing: 0.6 },
  timeCompact: { fontSize: 29 },
  timeTiny: { fontSize: 23 },
  timeLabel: { color: colors.secondary, fontFamily: fonts.medium, fontSize: 10, marginTop: 6, letterSpacing: 0.4 },
  timeLabelCompact: { marginTop: 4 },
  timeLabelTiny: { fontSize: 9, marginTop: 2 },
  audioProgress: { width: '100%', maxWidth: 390, marginTop: 22 },
  audioProgressCompact: { maxWidth: 340, marginTop: 12 },
  audioProgressTiny: { maxWidth: 300, marginTop: 6 },
  progressLabels: { flexDirection: 'row', justifyContent: 'space-between', marginTop: -3 },
  progressText: { color: colors.secondary, fontFamily: fonts.medium, fontSize: 10, fontVariant: ['tabular-nums'] },
  sessionProgress: { width: '100%', maxWidth: 340, height: 2, backgroundColor: colors.line, marginTop: 28 },
  sessionProgressCompact: { marginTop: 16 },
  sessionProgressTiny: { marginTop: 8 },
  sessionProgressFill: { height: 2, backgroundColor: colors.accent },
  error: { color: colors.error, fontFamily: fonts.regular, fontSize: 12, lineHeight: 18, textAlign: 'center', marginTop: 14, maxWidth: 380 },
  errorCompact: { fontSize: 11, lineHeight: 15, marginTop: 6 },
  errorTiny: { fontSize: 10, lineHeight: 13, marginTop: 4 },
  controls: { alignItems: 'center', marginTop: 20 },
  controlsCompact: { marginTop: 12 },
  controlsTiny: { marginTop: 4 },
  transport: { flexDirection: 'row', alignItems: 'center', gap: 22 },
  loopButton: { marginTop: 8 },
  loopButtonCompact: { marginTop: 4 },
  playButton: { width: 68, height: 68, borderRadius: radius.pill, backgroundColor: colors.text, alignItems: 'center', justifyContent: 'center' },
  playButtonCompact: { width: 60, height: 60, borderRadius: radius.pill },
  playButtonTiny: { width: 50, height: 50, borderRadius: radius.pill },
  playIcon: { marginLeft: 3 },
  bottomControls: { width: '100%', maxWidth: 390, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6, marginTop: 16 },
  bottomControlsCompact: { marginTop: 8 },
  bottomControlsTiny: { marginTop: 2 },
  auxButtonCompact: { width: 36, height: 36 },
  auxButtonTiny: { width: 30, height: 30 },
  timerText: { color: colors.secondary, fontFamily: fonts.medium, fontSize: 10 },
  timerTextTiny: { fontSize: 9 },
  complete: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 30 },
  completeMark: { width: 150, height: 150, borderRadius: 75, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center', marginBottom: 38 },
  completeInner: { width: 94, height: 94, borderRadius: 47, backgroundColor: 'rgba(166, 181, 160, 0.13)', borderWidth: 1, borderColor: 'rgba(166, 181, 160, 0.4)' },
  completeTitle: { color: colors.text, fontFamily: fonts.semibold, fontSize: 29, letterSpacing: -0.5, textAlign: 'center' },
  completeCopy: { color: colors.secondary, fontFamily: fonts.regular, fontSize: 13, marginTop: 12 },
  completeButton: { marginTop: 32 },
  again: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 14, marginTop: 6 },
  againText: { color: colors.secondary, fontFamily: fonts.medium, fontSize: 12 },
  modalNote: { color: palette.secondaryText, fontFamily: fonts.regular, fontSize: 12.5, lineHeight: 20, marginBottom: 22 },
  presetRow: { flexDirection: 'row', gap: 8, marginBottom: 24 },
  presetChip: { flex: 1, minHeight: 62, borderRadius: radius.control, borderWidth: 1.5, borderColor: 'transparent', paddingHorizontal: 10, paddingVertical: 10, justifyContent: 'center' },
  presetName: { fontFamily: fonts.medium, fontSize: 13.5, letterSpacing: 0.2 },
  presetNameActive: { fontFamily: fonts.semibold },
  presetNote: { fontFamily: fonts.medium, fontSize: 10, marginTop: 4, letterSpacing: 0.1 },
  endActions: { alignItems: 'stretch', gap: 6 },
  timerChoices: { flexDirection: 'row', flexWrap: 'wrap', gap: 9 },
  timerChoice: { backgroundColor: palette.warmCard, borderRadius: radius.pill, paddingHorizontal: 17, minHeight: 42, justifyContent: 'center' },
  timerChoiceText: { color: palette.text, fontFamily: fonts.medium, fontSize: 13.5 },
  breathSetting: { marginBottom: 16 },
  breathLabels: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  breathLabel: { color: palette.text, fontFamily: fonts.medium, fontSize: 13 },
  breathValue: { color: palette.secondaryText, fontFamily: fonts.medium, fontSize: 12 },
  doneButton: { marginTop: 10 },
});
