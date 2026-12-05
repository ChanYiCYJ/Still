import { useEffect, useState } from 'react';
import { Platform, useWindowDimensions } from 'react-native';

const getWebWidth = () => (Platform.OS === 'web' && typeof window !== 'undefined' ? window.innerWidth : 0);
const getWebHeight = () => (Platform.OS === 'web' && typeof window !== 'undefined' ? window.innerHeight : 0);

function useWebSize(measure: () => number) {
  // The first client render has to match the static export exactly (zero),
  // otherwise hydration mismatches and the server markup is kept as-is.
  // Measure right after mount instead, then keep listening.
  const [size, setSize] = useState(0);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const update = () => {
      setSize(measure());
    };
    update();
    const frame = requestAnimationFrame(update);
    const timer = setTimeout(update, 300);
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    // Mobile browsers resize the visual viewport while the address/tool bar
    // animates; not every engine emits a window resize for that.
    window.visualViewport?.addEventListener('resize', update);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
      window.visualViewport?.removeEventListener('resize', update);
    };
  }, [measure]);

  return size;
}

export function useViewportWidth() {
  const { width: nativeWidth } = useWindowDimensions();
  const webWidth = useWebSize(getWebWidth);
  // No fallback on web: the very first client render must match the static
  // export (which renders with no window, i.e. zero). Falling back to
  // `useWindowDimensions` here re-introduced a hydration mismatch and React
  // then kept the server markup, so responsive classes never updated.
  return Platform.OS === 'web' ? webWidth : nativeWidth;
}

export function useViewportHeight() {
  const { height: nativeHeight } = useWindowDimensions();
  const webHeight = useWebSize(getWebHeight);
  return Platform.OS === 'web' ? webHeight : nativeHeight;
}

export function useIsDesktop() {
  return useViewportWidth() >= 900;
}
