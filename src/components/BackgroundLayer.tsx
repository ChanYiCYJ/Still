import { Image } from 'expo-image';
import { memo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import type { AudioTrack } from '../features/audio/types';
import { backgroundSources } from '../features/background/sources';
import { backgroundThemeForTrack, type BackgroundTheme } from '../features/background/theme';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useTheme } from '../hooks/useTheme';

const crossDissolve = {
  duration: 420,
  timing: 'ease-in-out',
  effect: 'cross-dissolve',
} as const;

type Props = {
  track: AudioTrack | null;
};

export const BackgroundLayer = memo(function BackgroundLayer({ track }: Props) {
  const { colors, darkMode } = useTheme();
  const reducedMotion = useReducedMotion();
  const [failedTheme, setFailedTheme] = useState<BackgroundTheme | null>(null);
  const requestedTheme = backgroundThemeForTrack(track);
  const theme = failedTheme === requestedTheme ? 'default' : requestedTheme;

  return (
    <View
      pointerEvents="none"
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={[StyleSheet.absoluteFill, styles.layer, { backgroundColor: colors.background }]}
    >
      <Image
        source={backgroundSources[theme]}
        placeholder={backgroundSources.default}
        alt=""
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        contentPosition="center"
        cachePolicy="memory-disk"
        loading="eager"
        transition={reducedMotion ? 0 : crossDissolve}
        onError={() => {
          if (theme !== 'default') setFailedTheme(requestedTheme);
        }}
      />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.background, opacity: darkMode ? 0.7 : 0.76 }]} />
    </View>
  );
});

const styles = StyleSheet.create({
  layer: { zIndex: 0 },
});
