import { useSyncExternalStore } from 'react';
import { useStillStore } from '../store/useStillStore';

const subscribe = (onChange: () => void) => useStillStore.persist.onFinishHydration(onChange);
const getSnapshot = () => useStillStore.persist.hasHydrated();
// The static export renders before storage exists, so the server always
// reports "not ready" and the client matches it on the first render.
const getServerSnapshot = () => false;

/**
 * True once the persisted Still state has been read from storage. Screens use
 * this to avoid rendering Home (or onboarding) against default state.
 */
export function useStoreHydration() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
