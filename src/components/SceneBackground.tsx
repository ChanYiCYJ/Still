import { Image } from 'expo-image';
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import type { AudioTrack } from '../features/audio/types';
import { backgroundSources } from '../features/background/sources';
import { backgroundThemeForTrack, type BackgroundTheme } from '../features/background/theme';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useTheme } from '../hooks/useTheme';

type Layer = {
  key: BackgroundTheme;
  source: number;
};

export function SceneBackground({ track }: { track: AudioTrack | null }) {
  const { colors, darkMode } = useTheme();
  const reducedMotion = useReducedMotion();
  const theme = backgroundThemeForTrack(track);
  const [base, setBase] = useState<Layer | null>(null);
  const [incoming, setIncoming] = useState<Layer | null>(() => ({ key: theme, source: backgroundSources[theme] }));
  const [opacity] = useState(() => new Animated.Value(reducedMotion ? 1 : 0));
  const themeRef = useRef(theme);

  useEffect(() => {
    if (themeRef.current === theme) return;
    themeRef.current = theme;
    setIncoming({ key: theme, source: backgroundSources[theme] });
    opacity.setValue(reducedMotion ? 1 : 0);
  }, [theme, reducedMotion, opacity]);

  const handleLoad = () => {
    if (!incoming) return;
    const layer = incoming;
    if (reducedMotion) {
      opacity.setValue(1);
      setBase(layer);
      setIncoming(null);
      return;
    }
    Animated.timing(opacity, {
      toValue: 1,
      duration: 380,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (!finished || themeRef.current !== layer.key) return;
      setBase(layer);
      setIncoming(null);
    });
  };

  return (
    <View
      pointerEvents="none"
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={[StyleSheet.absoluteFill, styles.layer, { backgroundColor: colors.background }]}
    >
      {base ? (
        <Image
          source={base.source}
          alt=""
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          contentPosition="center"
          cachePolicy="memory-disk"
          transition={0}
        />
      ) : null}
      {incoming ? (
        <Animated.View style={[StyleSheet.absoluteFill, { opacity }]}>
          <Image
            source={incoming.source}
            alt=""
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            contentPosition="center"
            cachePolicy="memory-disk"
            transition={0}
            onLoad={handleLoad}
            onError={() => {
              const fallback = { key: incoming.key, source: backgroundSources.default };
              if (incoming.source === fallback.source) return;
              setIncoming(fallback);
            }}
          />
        </Animated.View>
      ) : null}
      <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.background, opacity: darkMode ? 0.8 : 0.72 }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  layer: { zIndex: 0 },
});
