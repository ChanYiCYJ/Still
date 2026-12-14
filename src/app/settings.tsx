import Constants from 'expo-constants';
import { router } from 'expo-router';
import Head from 'expo-router/head';
import { ArrowRight, Bell, Download, Info, Library, Repeat2, Trash2, Upload } from 'lucide-react-native';
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { AppShell } from '../components/AppShell';
import { ChoiceChips, TextField } from '../components/FormControls';
import { PageHeader } from '../components/PageHeader';
import { QuietButton } from '../components/QuietButton';
import { QuietModal } from '../components/QuietModal';
import { QuietSlider } from '../components/QuietSlider';
import { BreathingPresetCard } from '../features/breathing/BreathingPresetCard';
import { breathingPresets, presetForPattern } from '../features/breathing/presets';
import { resolveMonthlyGoals } from '../features/calendar/goals';
import { StillSwitch } from '../components/StillSwitch';
import { fonts } from '../constants/theme';
import { usePlayerCommands } from '../features/player/PlayerSessionProvider';
import { clearAudioStorage, removeImportedAudio } from '../features/audio/importAudio';
import {
  backupFileName,
  createBackupFile,
  parseBackup,
  type ParseResult,
} from '../features/backup/backup';
import { pickBackup, saveBackup } from '../features/backup/backupIO';
import { restoreBackup } from '../features/backup/restore';
import { setDailyReminder } from '../features/notifications';
import { useTheme } from '../hooks/useTheme';
import { useViewportWidth } from '../hooks/useViewport';
import { useTranslation } from '../i18n';
import type { LanguagePreference } from '../i18n/types';
import { useStillStore, type ThemePreference } from '../store/useStillStore';

const appVersion = Constants.expoConfig?.version ?? '1.0.0';

export default function SettingsScreen() {
  const { colors, themePreference } = useTheme();
  const { t, locale, formatMinutes } = useTranslation();
  const viewportWidth = useViewportWidth();
  const compactLanguage = viewportWidth > 0 && viewportWidth < 560;
  const settings = useStillStore((state) => state.settings);
  const importedTracks = useStillStore((state) => state.importedTracks);
  const favorites = useStillStore((state) => state.favorites);
  const recent = useStillStore((state) => state.recent);
  const meditationRecords = useStillStore((state) => state.meditationRecords);
  const updateSettings = useStillStore((state) => state.updateSettings);
  const updateBreathing = useStillStore((state) => state.updateBreathing);
  const removeImportedTrack = useStillStore((state) => state.removeImportedTrack);
  const resetAll = useStillStore((state) => state.resetAll);
  const { stopSession } = usePlayerCommands();
  const [confirmReset, setConfirmReset] = useState(false);
  const [pendingRestore, setPendingRestore] = useState<Extract<ParseResult, { ok: true }> | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [editingLength, setEditingLength] = useState<string | null>(null);
  const monthlyGoals = resolveMonthlyGoals(settings.monthlyGoals);
  const lengthValue = editingLength ?? String(settings.defaultMinutes);
  const lengthInvalid = editingLength !== null && (Number(editingLength) < 1 || Number(editingLength) > 180);

  const themeOptions: { key: ThemePreference; labelKey: string }[] = [
    { key: 'system', labelKey: 'settings.system' },
    { key: 'light', labelKey: 'settings.light' },
    { key: 'dark', labelKey: 'settings.dark' },
  ];
  const languageOptions: { key: LanguagePreference; labelKey: string }[] = [
    { key: 'system', labelKey: 'settings.languageSystem' },
    { key: 'zh-CN', labelKey: 'settings.languageZhCN' },
    { key: 'zh-TW', labelKey: 'settings.languageZhTW' },
    { key: 'en', labelKey: 'settings.languageEn' },
  ];

  const chooseTheme = (preference: ThemePreference) => {
    updateSettings({
      themePreference: preference,
      // Kept in sync for anything that still reads the old flag.
      darkMode: preference === 'dark' ? true : preference === 'light' ? false : settings.darkMode,
    });
  };

  const changeLength = (text: string) => {
    const digits = text.replace(/[^\d]/g, '').slice(0, 3);
    setEditingLength(digits);
    const value = Number(digits);
    if (value >= 1 && value <= 180) updateSettings({ defaultMinutes: value });
  };

  const restoreLengthInput = () => setEditingLength(null);

  const toggleNotifications = async (enabled: boolean) => {
    const result = await setDailyReminder(enabled);
    if (result.ok) updateSettings({ notifications: enabled });
    setMessage(result.message);
  };

  const exportData = async () => {
    setBusy(true);
    setMessage(null);
    try {
      const backup = createBackupFile({
        importedTracks,
        favorites,
        recent,
        meditationRecords,
        settings,
      }, appVersion);
      const result = await saveBackup(JSON.stringify(backup, null, 2), backupFileName());
      setMessage(result.ok ? t('settings.backupReady') : result.message);
    } catch {
      setMessage(t('settings.backupFailed'));
    } finally {
      setBusy(false);
    }
  };

  const startImport = async () => {
    setBusy(true);
    setMessage(null);
    try {
      const picked = await pickBackup();
      if (!picked.ok) {
        if (!picked.cancelled) setMessage(picked.message ?? t('settings.fileReadFailed'));
        return;
      }
      const parsed = parseBackup(picked.contents, settings);
      if (!parsed.ok) {
        setMessage(t(parsed.errorKey));
        return;
      }
      setPendingRestore(parsed);
    } catch {
      setMessage(t('settings.fileReadFailed'));
    } finally {
      setBusy(false);
    }
  };

  const confirmRestore = async () => {
    if (!pendingRestore || busy) return;
    const pending = pendingRestore;
    setBusy(true);
    setMessage(null);
    try {
      stopSession();
      const result = await restoreBackup(pending.backup);
      setPendingRestore(null);
      const notes = pending.warnings.length
        ? [t('settings.restoredWarnings', { warnings: pending.warnings.map((warning) => t(warning.key)).join(' ') })]
        : [t('settings.restored')];
      if (result.missingAudio > 0) {
        notes.push(t('settings.restoreMissingAudio', { count: result.missingAudio }));
      }
      if (result.reminderMessage) notes.push(result.reminderMessage);
      setMessage(notes.join(' '));
    } catch {
      setPendingRestore(null);
      setMessage(t('settings.restoreFailed'));
    } finally {
      setBusy(false);
    }
  };

  const clearData = async () => {
    setBusy(true);
    setMessage(null);
    try {
      stopSession();
      for (const track of importedTracks) {
        try {
          await removeImportedAudio(track);
        } catch {
          // A single missing file must not block clearing the rest of the data.
        }
        removeImportedTrack(track.id);
      }
      try {
        await clearAudioStorage();
      } catch {
        // Unreferenced files may be locked by another tab; data still clears.
      }
      try {
        await setDailyReminder(false);
      } catch {
        // Clearing local data should still proceed if the OS rejects the call.
      }
      resetAll();
      setConfirmReset(false);
      setMessage(t('settings.cleared'));
    } catch {
      setMessage(t('settings.clearFailed'));
    } finally {
      setBusy(false);
    }
  };

  const sessionWord = t(meditationRecords.length === 1 ? 'common.session' : 'common.sessions');
  const fileWord = t(importedTracks.length === 1 ? 'common.file' : 'common.files');
  const language = settings.language ?? 'system';

  return (
    <AppShell contentStyle={styles.content}>
      <Head><title>{t('home.pageTitle')}</title></Head>
      <PageHeader eyebrow={t('settings.eyebrow')} title={t('settings.title')} description={t('settings.description')} />
      {message ? <Text style={[styles.message, { color: colors.secondary, backgroundColor: colors.surface }]}>{message}</Text> : null}

      <SettingsSection title={t('settings.appearance')} colors={colors}>
        <Text style={[styles.controlLabel, { color: colors.secondary }]}>{t('settings.theme')}</Text>
        <View style={[styles.segment, { backgroundColor: colors.surface, borderColor: colors.border }]} accessibilityRole="radiogroup">
          {themeOptions.map((option) => {
            const label = t(option.labelKey);
            const active = option.key === themePreference;
            return (
              <Pressable
                key={option.key}
                accessibilityRole="radio"
                accessibilityState={{ selected: active }}
                accessibilityLabel={t('settings.themeA11y', { theme: label })}
                onPress={() => chooseTheme(option.key)}
                style={[styles.segmentItem, active && { backgroundColor: colors.surfaceStrong }]}
              >
                <Text style={[styles.segmentLabel, { color: active ? colors.text : colors.secondary }, active && styles.segmentLabelActive]}>
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>
        <Text style={[styles.sectionNote, { color: colors.secondary }]}>
          {themePreference === 'system'
            ? t('settings.themeNoteSystem')
            : themePreference === 'dark'
              ? t('settings.themeNoteDark')
              : t('settings.themeNoteLight')}
        </Text>

        <Text style={[styles.controlLabel, styles.languageLabel, { color: colors.secondary }]}>{t('settings.language')}</Text>
        <View
          style={[
            styles.languageGroup,
            compactLanguage && styles.languageGroupCompact,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
          accessibilityRole="radiogroup"
        >
          {languageOptions.map((option) => {
            const active = language === option.key;
            return (
              <Pressable
                key={option.key}
                accessibilityRole="radio"
                accessibilityState={{ selected: active }}
                accessibilityLabel={t(option.labelKey)}
                onPress={() => updateSettings({ language: option.key })}
                style={[
                  styles.languageItem,
                  compactLanguage && styles.languageItemCompact,
                  active && { backgroundColor: colors.surfaceStrong },
                ]}
              >
                <Text style={[styles.languageText, { color: active ? colors.text : colors.secondary }, active && styles.segmentLabelActive]}>
                  {t(option.labelKey)}
                </Text>
              </Pressable>
            );
          })}
        </View>
        <Text style={[styles.sectionNote, { color: colors.secondary }]}>{t('settings.languageNote')}</Text>
      </SettingsSection>

      <SettingsSection title={t('settings.yourAudio')} colors={colors}>
        <SettingRow icon={Library} title={t('settings.audioLibrary')} subtitle={t('settings.audioLibrarySubtitle')} colors={colors} onPress={() => router.push('/library')} />
        <ToggleRow icon={Repeat2} title={t('settings.loopAudio')} subtitle={t('settings.loopAudioSubtitle')} value={settings.loop} onChange={(loop) => updateSettings({ loop })} colors={colors} />
        <View style={styles.volumeBlock}>
          <View style={styles.volumeHeader}>
            <View style={styles.rowCopy}>
              <Text style={[styles.rowTitle, { color: colors.text }]}>{t('settings.volume')}</Text>
              <Text style={[styles.rowSubtitle, { color: colors.secondary }]}>{t('settings.volumeSubtitle')}</Text>
            </View>
            <Text style={[styles.volumeValue, { color: colors.text }]}>{Math.round(settings.volume * 100)}%</Text>
          </View>
          <QuietSlider
            value={settings.volume}
            step={0.01}
            onValueChange={(value) => updateSettings({ volume: value })}
            color={colors.forest}
            trackColor={colors.border}
            accessibilityLabel={t('settings.volume')}
          />
        </View>
      </SettingsSection>

      <SettingsSection title={t('settings.meditation')} colors={colors}>
        <Text style={[styles.controlLabel, { color: colors.secondary }]}>{t('settings.defaultLength')}</Text>
        <ChoiceChips choices={['3', '5', '10', '15', '20', '30']} value={String(settings.defaultMinutes)} onChange={(value) => { setEditingLength(null); updateSettings({ defaultMinutes: Number(value) }); }} />
        <View style={styles.customLength}>
          <TextField
            label={t('settings.customLength')}
            value={lengthValue}
            onChangeText={changeLength}
            onBlur={restoreLengthInput}
            keyboardType="numeric"
            placeholder={t('settings.customLengthPlaceholder')}
          />
          <Text style={[styles.sectionNote, styles.customLengthNote, { color: lengthInvalid ? colors.danger : colors.secondary }]}>
            {lengthInvalid ? t('settings.customLengthInvalid') : t('settings.customLengthNote')}
          </Text>
        </View>
        <View style={[styles.breathingControl, Platform.OS === 'web' && styles.breathingControlWide]}>
          <Text style={[styles.controlLabel, { color: colors.secondary }]}>{t('settings.breathingRhythm')}</Text>
          <View style={styles.presetRow}>
            {breathingPresets.map((preset) => (
              <BreathingPresetCard
                key={preset.id}
                preset={preset}
                selected={presetForPattern(settings.breathing).id === preset.id}
                onPress={() => updateBreathing(preset.pattern)}
              />
            ))}
          </View>
        </View>
        <ToggleRow icon={Bell} title={t('settings.dailyReminder')} subtitle={Platform.OS === 'web' ? t('settings.dailyReminderWeb') : t('settings.dailyReminderNative')} value={settings.notifications} onChange={(value) => void toggleNotifications(value)} colors={colors} disabled={Platform.OS === 'web'} />
      </SettingsSection>

      <SettingsSection title={t('settings.monthlyGoals')} colors={colors}>
        <Text style={[styles.dataCopy, { color: colors.secondary }]}>{t('settings.monthlyGoalsNote')}</Text>
        <View style={styles.goalBlock}>
          <Text style={[styles.controlLabel, { color: colors.secondary }]}>{t('settings.goalMinutes')}</Text>
          <ChoiceChips
            choices={['300', '600', '900', '1200']}
            value={String(monthlyGoals.minutes)}
            onChange={(value) => updateSettings({ monthlyGoals: { ...monthlyGoals, minutes: Number(value) } })}
            renderLabel={(value) => formatMinutes(Number(value))}
          />
        </View>
        <View style={styles.goalBlock}>
          <Text style={[styles.controlLabel, { color: colors.secondary }]}>{t('settings.goalSessions')}</Text>
          <ChoiceChips
            choices={['10', '20', '30']}
            value={String(monthlyGoals.sessions)}
            onChange={(value) => updateSettings({ monthlyGoals: { ...monthlyGoals, sessions: Number(value) } })}
          />
        </View>
        <View style={styles.goalBlock}>
          <Text style={[styles.controlLabel, { color: colors.secondary }]}>{t('settings.goalDays')}</Text>
          <ChoiceChips
            choices={['10', '20', '30']}
            value={String(monthlyGoals.days)}
            onChange={(value) => updateSettings({ monthlyGoals: { ...monthlyGoals, days: Number(value) } })}
          />
        </View>
      </SettingsSection>

      <SettingsSection title={t('settings.dataStorage')} colors={colors}>
        <Text style={[styles.dataCopy, { color: colors.secondary }]}>
          {t('settings.dataSummary', {
            files: importedTracks.length,
            sessions: meditationRecords.length,
            fileWord,
            sessionWord,
          })}
        </Text>
        <SettingRow icon={Download} title={t('settings.exportData')} subtitle={t('settings.exportSubtitle')} colors={colors} onPress={() => void exportData()} actionLabel={busy ? t('settings.working') : t('settings.export')} />
        <SettingRow icon={Upload} title={t('settings.importData')} subtitle={t('settings.importSubtitle')} colors={colors} onPress={() => void startImport()} actionLabel={t('settings.import')} />
        <SettingRow icon={Trash2} title={t('settings.clearData')} subtitle={t('settings.clearSubtitle')} colors={colors} onPress={() => setConfirmReset(true)} actionLabel={t('settings.clear')} />
        <Text style={[styles.sectionNote, { color: colors.secondary }]}>{t('settings.dataNote')}</Text>
      </SettingsSection>

      <SettingsSection title={t('settings.about')} colors={colors}>
        <SettingRow icon={Info} title={t('settings.aboutCredits')} subtitle={t('settings.aboutSubtitle', { version: appVersion })} colors={colors} onPress={() => router.push('/library')} actionLabel={t('settings.credits')} />
        <Text style={[styles.about, { color: colors.secondary }]}>{t('settings.aboutCopy')}</Text>
      </SettingsSection>

      <QuietModal visible={confirmReset} onClose={() => setConfirmReset(false)} title={t('settings.clearModalTitle')}>
        <Text style={[styles.confirmCopy, { color: colors.secondary }]}>{t('settings.clearModalBody')}</Text>
        <QuietButton label={busy ? t('settings.clearing') : t('settings.clearConfirm')} onPress={() => void clearData()} disabled={busy} />
        <QuietButton label={t('settings.keepSpace')} variant="text" onPress={() => setConfirmReset(false)} disabled={busy} />
      </QuietModal>

      <QuietModal visible={Boolean(pendingRestore)} onClose={() => setPendingRestore(null)} title={t('settings.restoreTitle')}>
        <Text style={[styles.confirmCopy, { color: colors.secondary }]}>
          {t('settings.restoreBody')}
        </Text>
        {pendingRestore ? (
          <Text style={[styles.backupFacts, { color: colors.secondary }]}>
            {t('settings.restoreFacts', {
              sessions: pendingRestore.summary.sessions,
              days: pendingRestore.summary.activeDays,
              files: pendingRestore.summary.audioFiles,
              sessionWord: t(pendingRestore.summary.sessions === 1 ? 'common.session' : 'common.sessions'),
              dayWord: t(pendingRestore.summary.activeDays === 1 ? 'common.activeDay' : 'common.activeDays'),
              fileWord: t(pendingRestore.summary.audioFiles === 1 ? 'common.entry' : 'common.entries'),
            })}
            {pendingRestore.summary.exportedAt
              ? `\n${t('settings.exportedOn', {
                  date: new Date(pendingRestore.summary.exportedAt).toLocaleDateString(locale),
                })}`
              : ''}
          </Text>
        ) : null}
        {pendingRestore?.warnings.length ? (
          <Text style={[styles.backupWarning, { color: colors.secondary }]}>{pendingRestore.warnings.map((warning) => t(warning.key)).join(' ')}</Text>
        ) : null}
        <QuietButton label={busy ? t('settings.working') : t('settings.restore')} onPress={() => void confirmRestore()} disabled={busy} />
        <QuietButton label={t('settings.cancel')} variant="text" onPress={() => setPendingRestore(null)} disabled={busy} />
      </QuietModal>
    </AppShell>
  );
}

type RowColors = ReturnType<typeof useTheme>['colors'];

function SettingsSection({ title, colors, children }: { title: string; colors: RowColors; children: React.ReactNode }) {
  return <View style={[styles.section, { borderColor: colors.border }]}><Text style={[styles.sectionTitle, { color: colors.text }]}>{title}</Text>{children}</View>;
}

function SettingRow({ icon: Icon, title, subtitle, colors, onPress, actionLabel }: { icon: typeof Library; title: string; subtitle: string; colors: RowColors; onPress: () => void; actionLabel?: string }) {
  const { t } = useTranslation();
  return (
    <View style={styles.row}>
      <Icon size={19} strokeWidth={1.4} color={colors.secondary} />
      <View style={styles.rowCopy}><Text style={[styles.rowTitle, { color: colors.text }]}>{title}</Text><Text style={[styles.rowSubtitle, { color: colors.secondary }]}>{subtitle}</Text></View>
      <QuietButton label={actionLabel ?? t('common.open')} icon={ArrowRight} variant="text" onPress={onPress} />
    </View>
  );
}

function ToggleRow({ icon: Icon, title, subtitle, value, onChange, colors, disabled }: { icon: typeof Bell; title: string; subtitle: string; value: boolean; onChange: (value: boolean) => void; colors: RowColors; disabled?: boolean }) {
  return (
    <View style={[styles.row, disabled && styles.disabled]}>
      <Icon size={19} strokeWidth={1.4} color={colors.secondary} />
      <View style={styles.rowCopy}><Text style={[styles.rowTitle, { color: colors.text }]}>{title}</Text><Text style={[styles.rowSubtitle, { color: colors.secondary }]}>{subtitle}</Text></View>
      <StillSwitch value={value} onValueChange={onChange} disabled={disabled} accessibilityLabel={title} />
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: 148 },
  message: { fontFamily: fonts.regular, padding: 15, borderRadius: 12, fontSize: 12.5, lineHeight: 20, marginBottom: 24 },
  section: { borderTopWidth: 1, paddingVertical: 32 },
  sectionTitle: { fontFamily: fonts.semibold, fontSize: 23, letterSpacing: -0.3, marginBottom: 26 },
  segment: { flexDirection: 'row', gap: 4, padding: 4, borderRadius: 999, borderWidth: StyleSheet.hairlineWidth, maxWidth: 340 },
  segmentItem: { flex: 1, minHeight: 38, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  segmentLabel: { fontFamily: fonts.medium, fontSize: 12.5 },
  segmentLabelActive: { fontFamily: fonts.semibold },
  languageLabel: { marginTop: 26 },
  languageGroup: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, padding: 4, borderRadius: 999, borderWidth: StyleSheet.hairlineWidth, alignSelf: 'flex-start', maxWidth: 480 },
  languageGroupCompact: { alignSelf: 'stretch', width: '100%', borderRadius: 18 },
  languageItem: { minHeight: 36, borderRadius: 999, paddingHorizontal: 15, alignItems: 'center', justifyContent: 'center' },
  languageItemCompact: { flexBasis: '44%', flexGrow: 1, minHeight: 44, paddingHorizontal: 10 },
  languageText: { fontFamily: fonts.medium, fontSize: 12.5 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 66 },
  rowCopy: { flex: 1, minWidth: 0 },
  rowTitle: { fontFamily: fonts.medium, fontSize: 13.5 },
  rowSubtitle: { fontFamily: fonts.regular, fontSize: 11.5, lineHeight: 18, marginTop: 4 },
  sectionNote: { fontFamily: fonts.regular, fontSize: 10.5, lineHeight: 17, marginTop: 16, maxWidth: 620 },
  controlLabel: { fontFamily: fonts.medium, fontSize: 11.5, letterSpacing: 0.2, marginBottom: 12 },
  breathingControl: { marginTop: 26, gap: 14 },
  breathingControlWide: { gap: 18 },
  presetRow: { flexDirection: 'row', gap: 10 },
  customLength: { marginTop: 22, maxWidth: 220 },
  customLengthNote: { marginTop: 0 },
  goalBlock: { marginBottom: 12 },
  volumeBlock: { marginTop: 24, maxWidth: 440 },
  volumeHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, marginBottom: 2 },
  volumeValue: { fontFamily: fonts.semibold, fontSize: 13, fontVariant: ['tabular-nums'], paddingTop: 1 },
  disabled: { opacity: 0.5 },
  dataCopy: { fontFamily: fonts.regular, fontSize: 12.5, lineHeight: 20, marginBottom: 8, maxWidth: 600 },
  about: { fontFamily: fonts.regular, fontSize: 11.5, lineHeight: 19, marginTop: 20, maxWidth: 650 },
  confirmCopy: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 21, marginBottom: 16 },
  backupFacts: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 20, marginBottom: 16 },
  backupWarning: { fontFamily: fonts.regular, fontSize: 11, lineHeight: 18, marginBottom: 16 },
});
