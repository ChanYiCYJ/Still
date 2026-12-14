import { Image } from 'expo-image';
import Head from 'expo-router/head';
import { ArrowRight, CalendarDays, Clock, Moon, Repeat2, Upload } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import {
  Animated,
  Easing,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BackgroundLayer } from '../../components/BackgroundLayer';
import { BrandMark } from '../../components/BrandMark';
import { QuietButton } from '../../components/QuietButton';
import { QuietModal } from '../../components/QuietModal';
import { radius, typography } from '../../constants/theme';
import { useAudio } from '../audio/AudioProvider';
import { builtInTracks } from '../audio/catalog';
import { parseBackup, type ParseResult } from '../backup/backup';
import { pickBackup } from '../backup/backupIO';
import { restoreBackup } from '../backup/restore';
import { BreathCircle } from '../breathing/BreathCircle';
import { backgroundSources } from '../background/sources';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useTheme } from '../../hooks/useTheme';
import { useIsDesktop, useViewportHeight } from '../../hooks/useViewport';
import { trackTitle, useTranslation } from '../../i18n';
import { useStillStore } from '../../store/useStillStore';

const STEP_COUNT = 4;

const stepCopy = [
  { titleKey: 'onboarding.welcomeTitle', subtitleKey: 'onboarding.welcomeSubtitle' },
  { titleKey: 'onboarding.soundTitle', subtitleKey: 'onboarding.soundSubtitle' },
  { titleKey: 'onboarding.breatheTitle', subtitleKey: 'onboarding.breatheSubtitle' },
  { titleKey: 'onboarding.momentsTitle', subtitleKey: 'onboarding.momentsSubtitle' },
] as const;

const demoBreathing = { inhale: 4, hold: 0, exhale: 6 };

const soundTiles = [
  { id: 'builtin-rain', theme: 'rain' as const },
  { id: 'builtin-ocean', theme: 'ocean' as const },
  { id: 'builtin-forest', theme: 'forest' as const },
];

const momentFeatures = [
  { key: 'onboarding.momentsTime', icon: Clock },
  { key: 'onboarding.momentsSessions', icon: Repeat2 },
  { key: 'onboarding.momentsDays', icon: CalendarDays },
  { key: 'onboarding.momentsReview', icon: Moon },
];

const presetCopy = [
  { nameKey: 'onboarding.breathePresetNatural', noteKey: 'onboarding.breathePresetNaturalNote' },
  { nameKey: 'onboarding.breathePresetGentle', noteKey: 'onboarding.breathePresetGentleNote' },
  { nameKey: 'onboarding.breathePresetBalanced', noteKey: 'onboarding.breathePresetBalancedNote' },
];

const calendarCells = Array.from({ length: 28 }, (_, index) => index);
const markedCells = new Set([3, 9, 10, 17]);

type Props = {
  onFinish: () => void;
};

export function OnboardingFlow({ onFinish }: Props) {
  const { colors } = useTheme();
  const { t, locale } = useTranslation();
  const desktop = useIsDesktop();
  const reducedMotion = useReducedMotion();
  const viewportHeight = useViewportHeight();
  const compact = !desktop && viewportHeight > 0 && viewportHeight < 640;
  const settings = useStillStore((state) => state.settings);
  const completeOnboarding = useStillStore((state) => state.completeOnboarding);
  const { stop } = useAudio();

  const [step, setStep] = useState(0);
  const [success, setSuccess] = useState(false);
  const [pending, setPending] = useState<Extract<ParseResult, { ok: true }> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [restoreNote, setRestoreNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [reveal] = useState(() => new Animated.Value(reducedMotion ? 1 : 0));
  const [rise] = useState(() => new Animated.Value(reducedMotion ? 0 : 10));

  useEffect(() => {
    if (reducedMotion) {
      reveal.setValue(1);
      rise.setValue(0);
      return;
    }
    reveal.setValue(0);
    rise.setValue(10);
    const animation = Animated.parallel([
      Animated.timing(reveal, { toValue: 1, duration: 380, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.timing(rise, { toValue: 0, duration: 380, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
    ]);
    animation.start();
    return () => animation.stop();
  }, [reveal, reducedMotion, rise, step, success]);

  // Completion is written when the person actually leaves the introduction,
  // so the imported success message can stay on screen until Continue.
  const finish = () => {
    completeOnboarding();
    onFinish();
  };

  const next = () => {
    setError(null);
    setStep((current) => Math.min(STEP_COUNT - 1, current + 1));
  };

  const startImport = async () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const picked = await pickBackup();
      if (!picked.ok) {
        if (!picked.cancelled) setError(picked.message ?? t('settings.fileReadFailed'));
        return;
      }
      const parsed = parseBackup(picked.contents, settings);
      if (!parsed.ok) {
        setError(t(parsed.errorKey));
        return;
      }
      setPending(parsed);
    } catch {
      setError(t('onboarding.importFailed'));
    } finally {
      setBusy(false);
    }
  };

  const confirmImport = async () => {
    if (!pending || busy) return;
    setBusy(true);
    try {
      stop();
      const result = await restoreBackup(pending.backup);
      setPending(null);
      setSuccess(true);
      setError(null);
      const notes: string[] = [];
      if (result.missingAudio > 0) notes.push(t('settings.restoreMissingAudio', { count: result.missingAudio }));
      if (result.reminderMessage) notes.push(result.reminderMessage);
      setRestoreNote(notes.length ? notes.join(' ') : null);
    } catch {
      setPending(null);
      setError(t('onboarding.importFailed'));
    } finally {
      setBusy(false);
    }
  };

  const welcomeVisual = (
    <View style={styles.rings}>
      <View style={[styles.ringLarge, { borderColor: `${colors.accent}33` }]} />
      <View style={[styles.ringSmall, { borderColor: `${colors.accent}55` }]} />
      <BrandMark size={56} color={colors.text} />
    </View>
  );

  const soundVisual = (
    <View style={styles.tilesRow}>
      {soundTiles.map((tile) => {
        const track = builtInTracks.find((item) => item.id === tile.id);
        const title = track ? trackTitle(track, t) : tile.id;
        return (
          <View key={tile.id} style={styles.tile}>
            <View style={[styles.tileImage, { backgroundColor: colors.surface }]}>
              <Image
                source={backgroundSources[tile.theme]}
                placeholder={backgroundSources.default}
                alt=""
                style={StyleSheet.absoluteFill}
                contentFit="cover"
                contentPosition="center"
                cachePolicy="memory-disk"
                transition={0}
              />
              <View style={styles.tileShade} />
            </View>
            <Text numberOfLines={1} style={[styles.tileLabel, { color: colors.secondary }]}>{title}</Text>
          </View>
        );
      })}
    </View>
  );

  const breatheVisual = (
    <BreathCircle pattern={demoBreathing} running color={colors.accent} size={desktop ? 232 : 208} showLabels={false} />
  );

  const momentsVisual = (
    <View style={styles.calendar} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {calendarCells.map((cell) => {
        const marked = markedCells.has(cell);
        return (
          <View key={cell} style={styles.calendarCell}>
            <View
              style={[
                styles.calendarDot,
                marked && { backgroundColor: `${colors.accent}66`, transform: [{ scale: 1.15 }] },
              ]}
            />
          </View>
        );
      })}
    </View>
  );

  const visuals = [welcomeVisual, soundVisual, breatheVisual, momentsVisual];
  const copy = stepCopy[step];
  const titleStyle = desktop ? styles.titleDesktop : styles.title;

  return (
    <View style={[styles.overlay, { backgroundColor: colors.background }]}>
      <BackgroundLayer track={null} />
      <SafeAreaView
        edges={['top', 'bottom']}
        style={[
          styles.safe,
          Platform.OS === 'web' ? styles.safeWeb : null,
          Platform.OS === 'web' && viewportHeight > 0 ? { height: viewportHeight } : null,
        ]}
      >
      <Head><title>{t('onboarding.pageTitle')}</title></Head>
      <View style={[styles.shell, desktop && styles.shellDesktop]}>
        <View style={styles.topSpace} />

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.centerBlock}>
            <Animated.View
              key={success ? 'success' : step}
              style={[styles.stepBody, { opacity: reveal, transform: [{ translateY: rise }] }]}
            >
              {success ? (
                <>
                  <View style={[styles.visual, compact && styles.visualCompact]}>
                    <View style={styles.rings}>
                      <View style={[styles.ringLarge, { borderColor: `${colors.accent}33` }]} />
                      <View style={[styles.ringSmall, { borderColor: `${colors.accent}55` }]} />
                      <BrandMark size={52} color={colors.text} />
                    </View>
                  </View>
                  <Text style={[titleStyle, { color: colors.text }, compact && styles.titleCompact]}>{t('onboarding.importSuccessTitle')}</Text>
                  <Text style={[styles.subtitle, { color: colors.secondary }, compact && styles.subtitleCompact]}>{t('onboarding.importSuccessBody')}</Text>
                  {restoreNote ? (
                    <Text style={[styles.error, { color: colors.secondary }]}>{restoreNote}</Text>
                  ) : null}
                </>
              ) : (
                <>
                  <View style={[styles.visual, compact && styles.visualCompact]}>{visuals[step]}</View>
                  <Text style={[titleStyle, { color: colors.text }, compact && styles.titleCompact]}>{t(copy.titleKey)}</Text>
                  <Text style={[styles.subtitle, { color: colors.secondary }, compact && styles.subtitleCompact]}>{t(copy.subtitleKey)}</Text>

                  {step === 1 ? (
                    <>
                      <View style={[styles.metaList, compact && styles.metaListCompact]}>
                        <Text style={[styles.metaItem, { color: colors.secondary }]}>{t('onboarding.soundBuiltIn')}</Text>
                        <Text style={[styles.metaItem, { color: colors.secondary }]}>{t('onboarding.soundFavorites')}</Text>
                        <Text style={[styles.metaItem, { color: colors.secondary }]}>{t('onboarding.soundImports')}</Text>
                      </View>
                      <Text style={[styles.note, { color: colors.secondary }, compact && styles.noteCompact]}>{t('onboarding.soundPreviewNote')}</Text>
                    </>
                  ) : null}

                  {step === 2 ? (
                    <>
                      <View style={[styles.presetRow, compact && styles.presetRowCompact]}>
                        {presetCopy.map((preset) => (
                          <View
                            key={preset.nameKey}
                            style={[styles.presetChip, { backgroundColor: colors.surface, borderColor: colors.border }]}
                          >
                            <Text style={[styles.presetName, { color: colors.text }]}>{t(preset.nameKey)}</Text>
                            <Text style={[styles.presetNote, { color: colors.secondary }]}>{t(preset.noteKey)}</Text>
                          </View>
                        ))}
                      </View>
                      <Text style={[styles.note, { color: colors.secondary }, compact && styles.noteCompact]}>{t('onboarding.breathePreviewNote')}</Text>
                    </>
                  ) : null}

                  {step === 3 ? (
                    <View style={[styles.featureGrid, compact && styles.featureGridCompact]}>
                      {momentFeatures.map(({ key, icon: Icon }) => (
                        <View key={key} style={styles.featureItem}>
                          <Icon size={15} strokeWidth={1.5} color={colors.accentDark} />
                          <Text style={[styles.featureLabel, { color: colors.text }]}>{t(key)}</Text>
                        </View>
                      ))}
                    </View>
                  ) : null}
                </>
              )}
            </Animated.View>
          </View>

          <View style={[styles.bottom, compact && styles.bottomCompact]}>
            {!success ? (
              <View
                style={[styles.dots, compact && styles.dotsCompact]}
                accessibilityRole="progressbar"
                accessibilityLabel={t('onboarding.progressA11y', { current: step + 1, total: STEP_COUNT })}
                accessibilityValue={{ min: 1, max: STEP_COUNT, now: step + 1 }}
              >
                {stepCopy.map((item, index) => (
                  <View
                    key={item.titleKey}
                    style={[
                      styles.dot,
                      { backgroundColor: index === step ? colors.forest : colors.divider },
                      index === step && styles.dotActive,
                    ]}
                  />
                ))}
              </View>
            ) : null}

            {success ? (
              <QuietButton
                label={t('onboarding.importSuccessContinue')}
                icon={ArrowRight}
                onPress={finish}
                style={styles.primary}
              />
            ) : step < STEP_COUNT - 1 ? (
              <>
                <QuietButton
                  label={t('onboarding.continue')}
                  icon={ArrowRight}
                  onPress={next}
                  style={styles.primary}
                />
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('onboarding.skipA11y')}
                  onPress={finish}
                  style={({ pressed }) => [styles.skipButton, pressed && styles.pressed]}
                >
                  <Text style={[styles.skipText, { color: colors.secondary }]}>{t('onboarding.skip')}</Text>
                </Pressable>
              </>
            ) : (
              <>
                <QuietButton
                  label={t('onboarding.begin')}
                  icon={ArrowRight}
                  onPress={finish}
                  style={styles.primary}
                />
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('onboarding.importData')}
                  disabled={busy}
                  onPress={() => void startImport()}
                  style={({ pressed }) => [styles.importButton, (pressed || busy) && styles.pressed]}
                >
                  <Upload size={14} strokeWidth={1.5} color={colors.secondary} />
                  <Text style={[styles.importLabel, { color: colors.secondary }]}>
                    {busy ? t('onboarding.importWorking') : t('onboarding.importData')}
                  </Text>
                </Pressable>
                {error ? (
                  <Text style={[styles.error, { color: colors.danger }]}>{error}</Text>
                ) : null}
              </>
            )}
          </View>
        </ScrollView>
      </View>

      <QuietModal visible={Boolean(pending)} onClose={() => setPending(null)} title={t('onboarding.importTitle')}>
        <Text style={[styles.modalCopy, { color: colors.secondary }]}>{t('onboarding.importBody')}</Text>
        <Text style={[styles.modalCopy, { color: colors.secondary }]}>{t('onboarding.importOverwrite')}</Text>
        {pending ? (
          <Text style={[styles.modalFacts, { color: colors.secondary }]}>
            {t('settings.restoreFacts', {
              sessions: pending.summary.sessions,
              days: pending.summary.activeDays,
              files: pending.summary.audioFiles,
              sessionWord: t(pending.summary.sessions === 1 ? 'common.session' : 'common.sessions'),
              dayWord: t(pending.summary.activeDays === 1 ? 'common.activeDay' : 'common.activeDays'),
              fileWord: t(pending.summary.audioFiles === 1 ? 'common.entry' : 'common.entries'),
            })}
            {pending.summary.exportedAt
              ? `\n${t('settings.exportedOn', {
                  date: new Date(pending.summary.exportedAt).toLocaleDateString(locale),
                })}`
              : ''}
          </Text>
        ) : null}
        {pending?.warnings.length ? (
          <Text style={[styles.modalWarning, { color: colors.secondary }]}>{pending.warnings.map((warning) => t(warning.key)).join(' ')}</Text>
        ) : null}
        <QuietButton label={busy ? t('onboarding.importWorking') : t('onboarding.importConfirm')} onPress={() => void confirmImport()} disabled={busy} />
        <QuietButton label={t('onboarding.importCancel')} variant="text" onPress={() => setPending(null)} disabled={busy} style={styles.modalCancel} />
      </QuietModal>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 3 },
  safe: { flex: 1 },
  safeWeb: { height: '100%', flexGrow: 0, flexShrink: 0, flexBasis: 'auto' } as ViewStyle,
  shell: { flex: 1, width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: 22 },
  shellDesktop: { maxWidth: 720, paddingHorizontal: 40 },
  topSpace: { height: 10 },
  skipButton: { minHeight: 44, paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center', marginTop: 2 },
  skipText: { ...typography.bodySmall, letterSpacing: 0.4 },
  pressed: { opacity: 0.6 },
  scroll: { flex: 1 },
  scrollContent: { flexGrow: 1, paddingBottom: 8 },
  centerBlock: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 8 },
  stepBody: { alignItems: 'center', width: '100%' },
  visual: { height: 212, alignItems: 'center', justifyContent: 'center', width: '100%' },
  visualCompact: { height: 162 },
  rings: { width: 190, height: 190, alignItems: 'center', justifyContent: 'center' },
  ringLarge: { position: 'absolute', width: 190, height: 190, borderRadius: 95, borderWidth: 1 },
  ringSmall: { position: 'absolute', width: 136, height: 136, borderRadius: 68, borderWidth: 1 },
  title: { ...typography.pageTitleCompact, textAlign: 'center', marginTop: 22, maxWidth: 420 },
  titleDesktop: { ...typography.heroTitle, textAlign: 'center', marginTop: 27, maxWidth: 520 },
  titleCompact: { fontSize: 25, lineHeight: 32, marginTop: 12 },
  subtitle: { ...typography.body, textAlign: 'center', marginTop: 14, maxWidth: 400, lineHeight: 24 },
  subtitleCompact: { marginTop: 9, lineHeight: 21 },
  tilesRow: { flexDirection: 'row', gap: 10, width: '100%', maxWidth: 420 },
  tile: { flex: 1, minWidth: 0 },
  tileImage: { width: '100%', aspectRatio: 1, borderRadius: radius.md, overflow: 'hidden' },
  tileShade: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: '#1F2A24', opacity: 0.16 },
  tileLabel: { ...typography.caption, textAlign: 'center', marginTop: 8, lineHeight: 15 },
  metaList: { marginTop: 18, alignItems: 'center', gap: 5 },
  metaListCompact: { marginTop: 10, gap: 3 },
  metaItem: { ...typography.auxiliary, letterSpacing: 0.2 },
  note: { ...typography.caption, textAlign: 'center', marginTop: 14, maxWidth: 340, lineHeight: 17 },
  noteCompact: { marginTop: 8 },
  presetRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, marginTop: 20 },
  presetRowCompact: { marginTop: 12 },
  presetChip: { minHeight: 46, paddingHorizontal: 16, paddingVertical: 8, borderRadius: radius.pill, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  presetName: { fontSize: 12, fontWeight: '500' },
  presetNote: { ...typography.caption, fontSize: 9.5, marginTop: 1 },
  calendar: { width: 224, flexDirection: 'row', flexWrap: 'wrap' },
  calendarCell: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  calendarDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: 'rgba(166, 181, 160, 0.28)' },
  featureGrid: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 22, width: '100%', maxWidth: 380 },
  featureGridCompact: { marginTop: 12 },
  featureItem: { flexBasis: '50%', flexGrow: 1, flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 34 },
  featureLabel: { fontSize: 11.5, letterSpacing: 0.1 },
  bottom: { paddingTop: 18, gap: 6, alignItems: 'center' },
  bottomCompact: { paddingTop: 10 },
  dots: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 16 },
  dotsCompact: { marginBottom: 10 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  dotActive: { width: 18 },
  primary: { width: '100%', maxWidth: 340, minHeight: 52, alignSelf: 'center' },
  importButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 44, paddingHorizontal: 14, marginTop: 2 },
  importLabel: { ...typography.bodySmall, letterSpacing: 0.2 },
  error: { ...typography.caption, lineHeight: 17, textAlign: 'center', maxWidth: 340, marginTop: 6 },
  modalCopy: { ...typography.bodySmall, marginBottom: 14 },
  modalFacts: { ...typography.bodySmall, marginBottom: 14 },
  modalWarning: { ...typography.auxiliary, marginBottom: 14 },
  modalCancel: { marginTop: 6 },
});
