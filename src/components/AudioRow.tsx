import { Heart, MoreHorizontal, Pause, Play } from 'lucide-react-native';
import { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { fonts, radius } from '../constants/theme';
import type { AudioTrack } from '../features/audio/types';
import { backgroundSourceForTrack } from '../features/background/sources';
import { useTheme } from '../hooks/useTheme';
import { categoryLabel, trackTitle, useTranslation } from '../i18n';
import { useStillStore } from '../store/useStillStore';
import { formatTime } from '../utils/format';
import { IconButton } from './IconButton';

export function AudioRow({ track, onPress, onMore, showCategory = true, onPreview, previewing = false }: {
  track: AudioTrack;
  onPress: () => void;
  onMore?: () => void;
  showCategory?: boolean;
  onPreview?: () => void;
  previewing?: boolean;
}) {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const favorites = useStillStore((state) => state.favorites);
  const toggleFavorite = useStillStore((state) => state.toggleFavorite);
  const [coverFailed, setCoverFailed] = useState(false);
  const favorite = favorites.includes(track.id);
  const scene = backgroundSourceForTrack(track);
  const title = trackTitle(track, t);
  const meta = track.duration > 0
    ? formatTime(track.duration)
    : track.origin === 'local'
      ? (track.mediaKind === 'video' ? t('audioRow.mp4Video') : t('audioRow.audioFile'))
      : t('audioRow.soundscape');

  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('common.openTrack', { title })}
        onPress={onPress}
        style={({ pressed }) => [styles.main, pressed && styles.rowPressed]}
      >
        <View style={[styles.artwork, { backgroundColor: colors.surface }]}>
          <Image
            source={track.cover && !coverFailed ? { uri: track.cover } : scene}
            style={styles.image}
            resizeMode="cover"
            onError={() => setCoverFailed(true)}
            accessible={false}
          />
        </View>
        <View style={styles.copy}>
          <Text numberOfLines={1} style={[styles.title, { color: colors.text }]}>{title}</Text>
          <Text numberOfLines={1} style={[styles.meta, { color: colors.secondary }]}>
            {showCategory ? `${categoryLabel(track.category, t)} · ` : ''}{meta}
          </Text>
        </View>
      </Pressable>
      {onPreview ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={previewing ? t('common.pausePreview', { title }) : t('common.preview', { title })}
          hitSlop={10}
          onPress={onPreview}
          style={({ pressed }) => [
            styles.preview,
            previewing && { backgroundColor: colors.sand },
            pressed && styles.favoritePressed,
          ]}
        >
          {previewing
            ? <Pause size={15} strokeWidth={1.8} color={colors.accentDark} fill={colors.accentDark} />
            : <Play size={15} strokeWidth={1.8} color={colors.secondary} />}
        </Pressable>
      ) : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={favorite ? t('common.favoriteRemove') : t('common.favoriteAdd')}
        hitSlop={10}
        onPress={() => toggleFavorite(track.id)}
        style={({ pressed }) => [styles.favorite, pressed && styles.favoritePressed]}
      >
        <Heart
          size={18}
          strokeWidth={1.6}
          color={favorite ? colors.accentDark : colors.secondary}
          fill={favorite ? colors.accentDark : 'transparent'}
        />
      </Pressable>
      {onMore ? <IconButton icon={MoreHorizontal} label={t('common.moreOptions', { title })} onPress={onMore} color={colors.secondary} size={19} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: 84, flexDirection: 'row', alignItems: 'center', gap: 6 },
  main: { flex: 1, minWidth: 0, minHeight: 84, flexDirection: 'row', alignItems: 'center', gap: 12 },
  rowPressed: { opacity: 0.62 },
  artwork: { width: 54, height: 54, borderRadius: radius.sm, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', marginRight: 2 },
  image: { width: '100%', height: '100%' },
  copy: { flex: 1, minWidth: 0 },
  title: { fontFamily: fonts.medium, fontSize: 15, letterSpacing: -0.15 },
  meta: { fontFamily: fonts.regular, fontSize: 11, marginTop: 6 },
  favorite: { width: 38, height: 38, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  preview: { width: 34, height: 34, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  favoritePressed: { opacity: 0.5 },
});
