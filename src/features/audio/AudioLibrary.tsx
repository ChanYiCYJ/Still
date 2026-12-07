import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AudioRow } from '../../components/AudioRow';
import { ChoiceChips, TextField } from '../../components/FormControls';
import { ImportAudioButton } from '../../components/ImportAudioButton';
import { QuietButton } from '../../components/QuietButton';
import { QuietModal } from '../../components/QuietModal';
import { useTheme } from '../../hooks/useTheme';
import { fonts } from '../../constants/theme';
import { trackDescription, trackTitle, useTranslation } from '../../i18n';
import { useStillStore } from '../../store/useStillStore';
import { useAudio } from './AudioProvider';
import { builtInTracks } from './catalog';
import { removeImportedAudio } from './importAudio';
import type { AudioTrack } from './types';

const filters = ['Built-in', 'My Music', 'Favorites', 'Recently Played'];
const filterKeys: Record<string, string> = {
  'Built-in': 'library.filters.builtIn',
  'My Music': 'library.filters.myMusic',
  Favorites: 'library.filters.favorites',
  'Recently Played': 'library.filters.recentlyPlayed',
};

export function AudioLibrary({ initialFilter = 'Built-in', showFilters = true }: { initialFilter?: string; showFilters?: boolean }) {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const importedTracks = useStillStore((state) => state.importedTracks);
  const favorites = useStillStore((state) => state.favorites);
  const recent = useStillStore((state) => state.recent);
  const renameTrack = useStillStore((state) => state.renameImportedTrack);
  const removeTrack = useStillStore((state) => state.removeImportedTrack);
  const { currentTrack, stop } = useAudio();
  const [filter, setFilter] = useState(initialFilter);
  const [selected, setSelected] = useState<AudioTrack | null>(null);
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const allTracks = useMemo(() => [...builtInTracks, ...importedTracks], [importedTracks]);
  const tracks = useMemo(() => {
    if (filter === 'My Music') return importedTracks;
    if (filter === 'Favorites') return allTracks.filter((track) => favorites.includes(track.id));
    if (filter === 'Recently Played') {
      return recent.map((entry) => allTracks.find((track) => track.id === entry.id)).filter((track): track is AudioTrack => Boolean(track));
    }
    return builtInTracks;
  }, [filter, importedTracks, allTracks, favorites, recent]);

  const open = (track: AudioTrack) => {
    router.push(`/music?id=${encodeURIComponent(track.id)}`);
  };

  const openActions = (track: AudioTrack) => {
    setSelected(track);
    setName(track.title);
    setError(null);
  };

  const remove = async () => {
    if (!selected || selected.origin !== 'local') return;
    try {
      if (currentTrack?.id === selected.id) stop();
      await removeImportedAudio(selected);
      removeTrack(selected.id);
      setSelected(null);
    } catch {
      setError(t('library.removeError'));
    }
  };

  const emptyCopy = filter === 'My Music'
    ? t('library.emptyMyMusic')
    : filter === 'Favorites'
      ? t('library.emptyFavorites')
      : t('library.emptyRecent');

  return (
    <View>
      {showFilters ? (
        <ChoiceChips
          choices={filters}
          value={filter}
          onChange={setFilter}
          renderLabel={(choice) => t(filterKeys[choice] ?? choice)}
        />
      ) : null}
      <View style={styles.list}>
        {tracks.map((track) => (
          <View key={track.id} style={[styles.rowWrap, { borderColor: colors.border }]}>
            <AudioRow track={track} onPress={() => open(track)} onMore={() => openActions(track)} />
          </View>
        ))}
        {!tracks.length ? (
          <View style={styles.empty}>
            <Text style={[styles.emptyText, { color: colors.secondary }]}>{emptyCopy}</Text>
            {filter === 'My Music' ? <ImportAudioButton /> : null}
          </View>
        ) : null}
      </View>

      <QuietModal
        visible={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.origin === 'local' ? t('library.myAudio') : t('library.aboutSound')}
      >
        {selected?.origin === 'local' ? (
          <View>
            <TextField label={t('library.audioName')} value={name} onChangeText={setName} />
            <Text style={[styles.meta, { color: colors.secondary }]}>{selected.fileName}{selected.size ? ` · ${(selected.size / 1024 / 1024).toFixed(1)} MB` : ''}</Text>
            {error ? <Text style={[styles.error, { color: colors.danger }]}>{error}</Text> : null}
            <QuietButton label={t('library.saveName')} onPress={() => { renameTrack(selected.id, name); setSelected(null); }} disabled={!name.trim()} />
            <QuietButton label={t('library.deleteAudio')} variant="text" onPress={() => void remove()} style={styles.deleteButton} />
          </View>
        ) : selected ? (
          <View>
            <Text style={[styles.soundTitle, { color: colors.text }]}>{trackTitle(selected, t)}</Text>
            <Text style={[styles.description, { color: colors.secondary }]}>{trackDescription(selected, t)}</Text>
            <Text style={[styles.meta, { color: colors.secondary }]}>{selected.author}{selected.license ? `\n${selected.license}` : ''}{selected.attribution ? `\n\n${selected.attribution}` : ''}</Text>
            {selected.sourceUrl ? <QuietButton label={t('library.viewSource')} variant="secondary" onPress={() => void Linking.openURL(selected.sourceUrl!)} /> : null}
            {selected.licenseUrl ? <QuietButton label={t('library.viewLicense')} variant="text" onPress={() => void Linking.openURL(selected.licenseUrl!)} /> : null}
          </View>
        ) : null}
      </QuietModal>
    </View>
  );
}

const styles = StyleSheet.create({
  list: { marginTop: 20 },
  rowWrap: { borderBottomWidth: StyleSheet.hairlineWidth },
  empty: { paddingVertical: 36, alignItems: 'flex-start', gap: 22 },
  emptyText: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 21 },
  meta: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 20, marginBottom: 24 },
  error: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 18, marginBottom: 16 },
  deleteButton: { marginTop: 8, alignSelf: 'flex-start' },
  soundTitle: { fontFamily: fonts.semibold, fontSize: 18, marginBottom: 12 },
  description: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 21, marginBottom: 20 },
});
