import { router, useLocalSearchParams } from 'expo-router';
import Head from 'expo-router/head';
import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MusicDetail } from '../features/audio/MusicDetail';
import { builtInTracks } from '../features/audio/catalog';
import { useTheme } from '../hooks/useTheme';
import { trackTitle, useTranslation } from '../i18n';
import { useStillStore } from '../store/useStillStore';

export default function MusicDetailScreen() {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const importedTracks = useStillStore((state) => state.importedTracks);
  const track = useMemo(
    () => [...builtInTracks, ...importedTracks].find((item) => item.id === id) ?? null,
    [id, importedTracks],
  );

  if (!track) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
        <View style={styles.missing}>
          <Text style={[styles.missingTitle, { color: colors.text }]}>{t('musicDetail.missing')}</Text>
          <Pressable onPress={() => router.replace('/')} accessibilityRole="button">
            <Text style={[styles.link, { color: colors.secondary }]}>{t('musicDetail.returnHome')}</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <>
      <Head><title>{t('musicDetail.pageTitle', { title: trackTitle(track, t) })}</title></Head>
      <MusicDetail track={track} />
    </>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  missing: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 30, gap: 18 },
  missingTitle: { fontSize: 17 },
  link: { fontSize: 13, textDecorationLine: 'underline' },
});
