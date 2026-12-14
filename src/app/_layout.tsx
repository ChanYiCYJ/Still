import { useFonts } from 'expo-font';
import { Stack as NativeStack, router, usePathname } from 'expo-router';
import {
  CardStyleInterpolators,
  Stack as JSStack,
  type StackCardInterpolationProps,
  type TransitionPreset,
} from 'expo-router/js-stack';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Easing, Platform, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { BackgroundLayer } from '../components/BackgroundLayer';
import { AudioProvider, useAudio } from '../features/audio/AudioProvider';
import { ensureDailyReminder } from '../features/notifications';
import { OnboardingFlow } from '../features/onboarding/OnboardingFlow';
import { PlayerOverlay } from '../features/player/PlayerOverlay';
import { PlayerSessionProvider } from '../features/player/PlayerSessionProvider';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useStoreHydration } from '../hooks/useStoreHydration';
import { useTheme } from '../hooks/useTheme';
import { useStillStore } from '../store/useStillStore';

type TransitionSpec = TransitionPreset['transitionSpec']['open'];

const softEasing = Easing.bezier(0.22, 1, 0.36, 1);
const timing = (duration: number): TransitionSpec => ({
  animation: 'timing',
  config: { duration, easing: softEasing },
});
const quietTransitionSpec = { open: timing(280), close: timing(220) };
const homeTransitionSpec = { open: timing(220), close: timing(200) };
const playerTransitionSpec = { open: timing(300), close: timing(240) };

function fadeCardStyle({ current, next }: StackCardInterpolationProps) {
  return {
    cardStyle: {
      opacity: next
        ? next.progress.interpolate({ inputRange: [0, 1], outputRange: [1, 0], extrapolate: 'clamp' })
        : current.progress.interpolate({ inputRange: [0, 1], outputRange: [0, 1], extrapolate: 'clamp' }),
    },
  };
}

function quietCardStyle({ current, next }: StackCardInterpolationProps) {
  return {
    cardStyle: {
      opacity: next
        ? next.progress.interpolate({ inputRange: [0, 1], outputRange: [1, 0], extrapolate: 'clamp' })
        : current.progress.interpolate({ inputRange: [0, 1], outputRange: [0, 1], extrapolate: 'clamp' }),
      transform: [{
        translateY: current.progress.interpolate({ inputRange: [0, 1], outputRange: [6, 0], extrapolate: 'clamp' }),
      }],
    },
  };
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Manrope_400Regular: require('../../assets/fonts/Manrope_400Regular.ttf'),
    Manrope_500Medium: require('../../assets/fonts/Manrope_500Medium.ttf'),
    Manrope_600SemiBold: require('../../assets/fonts/Manrope_600SemiBold.ttf'),
    Manrope_700Bold: require('../../assets/fonts/Manrope_700Bold.ttf'),
  });
  const fontsReady = fontsLoaded || Boolean(fontError);

  useEffect(() => {
    if (Platform.OS === 'web' || !fontsReady) return;
    void SplashScreen.hideAsync();
  }, [fontsReady]);

  return (
    <SafeAreaProvider>
      <AudioProvider>
        <PlayerSessionProvider>
          <AppNavigator fontsReady={fontsReady} />
        </PlayerSessionProvider>
      </AudioProvider>
    </SafeAreaProvider>
  );
}

function AppNavigator({ fontsReady }: { fontsReady: boolean }) {
  const { colors, darkMode } = useTheme();
  const reducedMotion = useReducedMotion();
  const hydrated = useStoreHydration();
  const pathname = usePathname();
  const hasCompletedOnboarding = useStillStore((state) => state.hasCompletedOnboarding);
  const updateSettings = useStillStore((state) => state.updateSettings);
  const [dismissed, setDismissed] = useState(false);
  const showIntro = hydrated && !hasCompletedOnboarding && !dismissed && pathname !== '/promo';
  const ready = hydrated && fontsReady;

  // The OS is the source of truth for reminders: a restored backup, a revoked
  // permission or an OS cleanup can all leave the stored flag out of date.
  useEffect(() => {
    if (!hydrated) return;
    const stored = useStillStore.getState().settings.notifications;
    let cancelled = false;
    void ensureDailyReminder(stored)
      .then((enabled) => {
        if (cancelled) return;
        // Skip when the user changed the preference while the check ran.
        if (useStillStore.getState().settings.notifications !== stored) return;
        if (enabled !== stored) updateSettings({ notifications: enabled });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [hydrated, updateSettings]);

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <StatusBar style={darkMode ? 'light' : 'dark'} />
      <CurrentTrackBackground />
      <View style={styles.navigator}>
        {Platform.OS === 'web'
          ? <WebAppStack backgroundColor={colors.background} reducedMotion={reducedMotion} />
          : <NativeAppStack backgroundColor={colors.background} reducedMotion={reducedMotion} />}
      </View>
      <PlayerOverlay />
      {showIntro ? (
        // The introduction lives above the navigator so the URL never has to
        // leave Home and a refresh always lands somewhere that exists.
        <OnboardingFlow
          onFinish={() => {
            setDismissed(true);
            router.replace('/');
          }}
        />
      ) : null}
      {!ready ? (
        <View style={[styles.veil, { backgroundColor: colors.background }]} />
      ) : null}
    </View>
  );
}

function CurrentTrackBackground() {
  const { currentTrack } = useAudio();
  return <BackgroundLayer track={currentTrack} />;
}

type StackProps = {
  backgroundColor: string;
  reducedMotion: boolean;
};

function NativeAppStack({ backgroundColor, reducedMotion }: StackProps) {
  return (
    <NativeStack screenOptions={{
      headerShown: false,
      animation: reducedMotion ? 'none' : 'fade',
      animationDuration: 280,
      contentStyle: { backgroundColor },
    }}>
      <NativeStack.Screen name="index" options={{ animationDuration: 220, contentStyle: { backgroundColor: 'transparent' } }} />
      <NativeStack.Screen name="library" />
      <NativeStack.Screen name="calendar" />
      <NativeStack.Screen name="settings" />
      <NativeStack.Screen name="music" options={{ animation: reducedMotion ? 'none' : 'fade', animationDuration: 300 }} />
    </NativeStack>
  );
}

function WebAppStack({ backgroundColor, reducedMotion }: StackProps) {
  return (
    <JSStack screenOptions={{
      headerShown: false,
      animation: reducedMotion ? 'none' : 'fade',
      cardShadowEnabled: false,
      cardOverlayEnabled: false,
      cardStyle: { backgroundColor },
      transitionSpec: quietTransitionSpec,
      cardStyleInterpolator: reducedMotion ? CardStyleInterpolators.forNoAnimation : quietCardStyle,
    }}>
      <JSStack.Screen name="index" options={{
        cardStyle: { backgroundColor: 'transparent' },
        transitionSpec: homeTransitionSpec,
        cardStyleInterpolator: reducedMotion ? CardStyleInterpolators.forNoAnimation : fadeCardStyle,
      }} />
      <JSStack.Screen name="library" />
      <JSStack.Screen name="calendar" />
      <JSStack.Screen name="settings" />
      <JSStack.Screen name="music" options={{
        animation: reducedMotion ? 'none' : 'fade',
        transitionSpec: playerTransitionSpec,
        cardStyleInterpolator: reducedMotion ? CardStyleInterpolators.forNoAnimation : fadeCardStyle,
      }} />
    </JSStack>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  navigator: { flex: 1, zIndex: 1 },
  veil: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 2 },
});
