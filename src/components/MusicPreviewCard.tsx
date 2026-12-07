import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { fonts } from '../constants/theme';
import { coverSourceForTrack } from '../features/background/covers';
import type { AudioTrack } from '../features/audio/types';
import { useTheme } from '../hooks/useTheme';
import { trackTitle, useTranslation } from '../i18n';
import { formatTime } from '../utils/format';

type Props = {
  track: AudioTrack;
  label: string;
  onPress: () => void;
  width?: number;
};

/**
 * Shared compact music preview used by both Recently Played and
 * Suggested for you on Home, so the two rows stay visually identical.
 */
export function MusicPreviewCard({ track, label, onPress, width = 132 }: Props) {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const title = trackTitle(track, t);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('common.openTrack', { title })}
      onPress={onPress}
      style={({ pressed }) => [styles.card, { width }, pressed && styles.pressed]}
    >
      <View style={[styles.imageWrap, { backgroundColor: colors.surfaceStrong }]}>
        <Image source={coverSourceForTrack(track)} style={styles.image} resizeMode="cover" accessible={false} />
      </View>
      <Text numberOfLines={1} style={[styles.title, { color: colors.text }]}>{title}</Text>
      <Text numberOfLines={1} style={[styles.meta, { color: colors.secondary }]}>
        {label} · {formatTime(track.duration)}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { gap: 0 },
  imageWrap: { width: '100%', aspectRatio: 4 / 3, borderRadius: 16, overflow: 'hidden' },
  image: { width: '100%', height: '100%' },
  title: { fontFamily: fonts.medium, fontSize: 14.5, lineHeight: 20, letterSpacing: -0.1, marginTop: 8 },
  meta: { fontFamily: fonts.regular, fontSize: 10.5, lineHeight: 15, marginTop: 3, fontVariant: ['tabular-nums'] },
  pressed: { opacity: 0.66 },
});
