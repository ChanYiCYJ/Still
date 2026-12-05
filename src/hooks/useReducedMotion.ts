import { useEffect, useState, useSyncExternalStore } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';

const motionQuery = '(prefers-reduced-motion: reduce)';

const subscribeToWebMotion = (onChange: () => void) => {
  if (Platform.OS !== 'web' || typeof window === 'undefined' || typeof window.matchMedia !== 'function') return () => {};
  const media = window.matchMedia(motionQuery);
  if (typeof media.addEventListener === 'function') {
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }
  media.addListener(onChange);
  return () => media.removeListener(onChange);
};

const getWebMotionSnapshot = () => Platform.OS === 'web'
  && typeof window !== 'undefined'
  && typeof window.matchMedia === 'function'
  && window.matchMedia(motionQuery).matches;
const getServerMotionSnapshot = () => false;

export function useReducedMotion() {
  const webReducedMotion = useSyncExternalStore(subscribeToWebMotion, getWebMotionSnapshot, getServerMotionSnapshot);
  const [nativeReducedMotion, setNativeReducedMotion] = useState(false);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    let mounted = true;
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setNativeReducedMotion);
    void AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (mounted) setNativeReducedMotion(enabled);
      })
      .catch(() => {});
    return () => {
      mounted = false;
      subscription.remove();
    };
  }, []);

  return Platform.OS === 'web' ? webReducedMotion : nativeReducedMotion;
}
