import { useSyncExternalStore } from 'react';
import { useColorScheme } from 'react-native';
import { darkColors, lightColors } from '../constants/theme';
import { useStillStore } from '../store/useStillStore';

const subscribeToMount = () => () => {};
const getMounted = () => true;
const getServerMounted = () => false;

export function useTheme() {
  const preference = useStillStore((state) => state.settings.themePreference);
  const systemScheme = useColorScheme();
  // The first render has to match the static export, so the system preference
  // is only read after hydration (same idea as the viewport hooks).
  const mounted = useSyncExternalStore(subscribeToMount, getMounted, getServerMounted);

  const resolved = preference === 'system'
    ? (mounted ? systemScheme ?? 'light' : 'light')
    : preference;
  const darkMode = resolved === 'dark';

  return {
    colors: darkMode ? darkColors : lightColors,
    darkMode,
    themePreference: preference,
    systemDark: systemScheme === 'dark',
  };
}
