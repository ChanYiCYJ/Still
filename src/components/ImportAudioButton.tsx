import { Plus } from 'lucide-react-native';
import { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { pickAndImportAudio } from '../features/audio/importAudio';
import type { AudioTrack } from '../features/audio/types';
import { useTheme } from '../hooks/useTheme';
import { useTranslation } from '../i18n';
import { useStillStore } from '../store/useStillStore';
import { QuietButton } from './QuietButton';

export function ImportAudioButton({ onImported, label }: { onImported?: (tracks: AudioTrack[]) => void; label?: string }) {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const addTracks = useStillStore((state) => state.addImportedTracks);
  const importedTracks = useStillStore((state) => state.importedTracks);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const buttonLabel = label ?? t('import.button');

  const importAudio = async () => {
    setBusy(true);
    setMessage(null);
    try {
      const result = await pickAndImportAudio(importedTracks);
      if (result.tracks.length) {
        addTracks(result.tracks);
        onImported?.(result.tracks);
      }
      const notes = [...result.errors];
      if (result.tracks.length) {
        notes.unshift(
          t('import.filesAdded', {
            count: result.tracks.length,
            unit: t(result.tracks.length === 1 ? 'common.file' : 'common.files'),
          }),
        );
      }
      setMessage(notes.join('\n') || null);
    } catch {
      setMessage(t('import.pickerFailed'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.wrapper}>
      <QuietButton label={busy ? t('import.importing') : buttonLabel} icon={busy ? undefined : Plus} variant="secondary" onPress={importAudio} disabled={busy} />
      {busy ? <ActivityIndicator color={colors.secondary} style={styles.loader} /> : null}
      {message ? <Text style={[styles.message, { color: colors.secondary }]}>{message}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { alignItems: 'flex-start', gap: 8 },
  loader: { alignSelf: 'center' },
  message: { fontSize: 12, lineHeight: 18, maxWidth: 440 },
});
