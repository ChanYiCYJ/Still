import { Image } from 'expo-image';
import { ChevronUp, Pause, Play } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { fonts, palette } from '../../constants/theme';
import { coverSourceForTrack } from '../background/covers';
import { categoryLabel, trackTitle, useTranslation } from '../../i18n';
import { usePlayerCommands, usePlayerSession } from './PlayerSessionProvider';

type Props = {
  /** The desktop sidebar is too narrow for a single row, so stack the controls. */
  stacked?: boolean;
};

/**
 * The session strip that is docked above the tab bar. It shares the same
 * session as the expanded player: nothing is restarted, only shown.
 */
export function MiniPlayer({ stacked = false }: Props) {
  const { t } = useTranslation();
  const { session, track, running } = usePlayerSession();
  const { expand, togglePlayback } = usePlayerCommands();

  if (!session || !track) return null;

  const title = trackTitle(track, t);
  const category = categoryLabel(track.category, t);
  const status = running
    ? t('player.miniPlaying', { category })
    : t('player.miniPaused', { category });

  return (
    <View style={[styles.card, stacked && styles.cardStacked]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('player.miniExpand', { title })}
        onPress={expand}
        style={({ pressed }) => [styles.main, pressed && styles.pressed]}
      >
        <Image
          source={coverSourceForTrack(track)}
          style={[styles.cover, stacked && styles.coverStacked]}
          contentFit="cover"
          alt=""
        />
        <View style={styles.copy}>
          <Text numberOfLines={1} style={[styles.title, stacked && styles.titleStacked]}>{title}</Text>
          <Text numberOfLines={1} style={styles.status}>{status}</Text>
        </View>
      </Pressable>

      <View style={[styles.controls, stacked && styles.controlsStacked]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={running ? t('player.miniPause', { title }) : t('player.miniPlay', { title })}
          onPress={togglePlayback}
          hitSlop={6}
          style={({ pressed }) => [styles.playButton, pressed && styles.pressed]}
        >
          {running
            ? <Pause size={15} color={palette.sageDeep} fill={palette.sageDeep} />
            : <Play size={15} color={palette.sageDeep} fill={palette.sageDeep} style={styles.playIcon} />}
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('player.miniExpand', { title })}
          onPress={expand}
          hitSlop={6}
          style={({ pressed }) => [styles.expandButton, pressed && styles.pressed]}
        >
          <ChevronUp size={18} strokeWidth={1.7} color={palette.forest} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingLeft: 14,
    paddingRight: 10,
    paddingVertical: 10,
  },
  cardStacked: {
    flexDirection: 'column',
    alignItems: 'stretch',
    gap: 9,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  main: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 11 },
  pressed: { opacity: 0.66 },
  cover: { width: 46, height: 46, borderRadius: 13, backgroundColor: palette.softGreen },
  coverStacked: { width: 38, height: 38, borderRadius: 11 },
  copy: { flex: 1, minWidth: 0 },
  title: { fontFamily: fonts.semibold, fontSize: 14.5, lineHeight: 19, letterSpacing: -0.1, color: palette.forest },
  titleStacked: { fontSize: 13.5, lineHeight: 18 },
  status: { marginTop: 2, fontFamily: fonts.medium, fontSize: 11, lineHeight: 15, letterSpacing: 0.1, color: palette.secondaryText },
  controls: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  controlsStacked: { justifyContent: 'flex-end' },
  playButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(225, 233, 226, 0.94)',
  },
  playIcon: { marginLeft: 2 },
  expandButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
