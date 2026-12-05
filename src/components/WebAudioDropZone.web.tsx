import { UploadCloud } from 'lucide-react-native';
import { useState } from 'react';
import { Text } from 'react-native';
import { importDroppedAudio } from '../features/audio/importAudio.web';
import { useTheme } from '../hooks/useTheme';
import { useTranslation } from '../i18n';
import { useStillStore } from '../store/useStillStore';

export function WebAudioDropZone() {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const addTracks = useStillStore((state) => state.addImportedTracks);
  const importedTracks = useStillStore((state) => state.importedTracks);
  const [active, setActive] = useState(false);
  const placeholder = t('import.dropZone');
  const [status, setStatus] = useState<string | null>(null);
  const message = status ?? placeholder;

  const handleFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    setStatus(t('import.saving'));
    const result = await importDroppedAudio(files, importedTracks);
    if (result.tracks.length) addTracks(result.tracks);
    setStatus(
      [
        ...(result.tracks.length ? [t('import.webFilesAdded', { count: result.tracks.length })] : []),
        ...result.errors,
      ].join(' ') || null,
    );
  };

  return (
    <div
      onDragOver={(event) => {
        event.preventDefault();
        setActive(true);
      }}
      onDragLeave={() => setActive(false)}
      onDrop={(event) => {
        event.preventDefault();
        setActive(false);
        void handleFiles(event.dataTransfer.files);
      }}
      style={{
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        padding: '8px 4px',
        borderRadius: 12,
        border: `1px solid ${active ? colors.accentDark : 'transparent'}`,
        background: active ? colors.surface : 'transparent',
        transition: 'background 180ms ease, border-color 180ms ease',
      }}
    >
      <UploadCloud size={15} strokeWidth={1.5} color={colors.secondary} />
      <Text style={{ color: colors.secondary, fontSize: 11 }}>{message}</Text>
    </div>
  );
}
