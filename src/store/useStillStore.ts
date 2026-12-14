import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { AudioTrack, RecentEntry } from '../features/audio/types';
import { naturalBreathing, normalizeBreathing } from '../features/breathing/presets';
import { defaultMonthlyGoals, resolveMonthlyGoals, type MonthlyGoals } from '../features/calendar/goals';
import type { MeditationRecord } from '../features/calendar/types';
import type { LanguagePreference } from '../i18n/types';

export type BreathingPattern = {
  inhale: number;
  hold: number;
  exhale: number;
};

export type ThemePreference = 'system' | 'light' | 'dark';

export type StillSettings = {
  defaultMinutes: number;
  breathing: BreathingPattern;
  volume: number;
  loop: boolean;
  darkMode: boolean;
  themePreference: ThemePreference;
  notifications: boolean;
  language: LanguagePreference;
  monthlyGoals: MonthlyGoals;
};

const defaultSettings: StillSettings = {
  defaultMinutes: 10,
  breathing: naturalBreathing,
  volume: 0.85,
  loop: false,
  darkMode: false,
  themePreference: 'system',
  notifications: false,
  language: 'system',
  monthlyGoals: defaultMonthlyGoals,
};

export type RestorableState = {
  importedTracks?: AudioTrack[];
  favorites?: string[];
  recent?: RecentEntry[];
  meditationRecords?: MeditationRecord[];
  settings?: StillSettings;
};

type StillState = {
  importedTracks: AudioTrack[];
  favorites: string[];
  recent: RecentEntry[];
  meditationRecords: MeditationRecord[];
  settings: StillSettings;
  hasCompletedOnboarding: boolean;
  completeOnboarding: () => void;
  addImportedTracks: (tracks: AudioTrack[]) => void;
  removeImportedTrack: (id: string) => void;
  renameImportedTrack: (id: string, title: string) => void;
  updateTrackDuration: (id: string, duration: number) => void;
  toggleFavorite: (id: string) => void;
  markRecent: (id: string) => void;
  addMeditationRecord: (record: MeditationRecord) => void;
  updateSettings: (patch: Partial<StillSettings>) => void;
  updateBreathing: (patch: Partial<BreathingPattern>) => void;
  resetAll: () => void;
  restoreState: (state: RestorableState) => void;
};

export const useStillStore = create<StillState>()(
  persist(
    (set) => ({
      importedTracks: [],
      favorites: [],
      recent: [],
      meditationRecords: [],
      settings: defaultSettings,
      hasCompletedOnboarding: false,
      completeOnboarding: () => set({ hasCompletedOnboarding: true }),
      addImportedTracks: (tracks) =>
        set((state) => ({ importedTracks: [...tracks, ...state.importedTracks] })),
      removeImportedTrack: (id) =>
        set((state) => ({
          importedTracks: state.importedTracks.filter((track) => track.id !== id),
          favorites: state.favorites.filter((item) => item !== id),
          recent: state.recent.filter((item) => item.id !== id),
        })),
      renameImportedTrack: (id, title) =>
        set((state) => ({
          importedTracks: state.importedTracks.map((track) =>
            track.id === id ? { ...track, title: title.trim() || track.title } : track,
          ),
        })),
      updateTrackDuration: (id, duration) =>
        set((state) => ({
          importedTracks: state.importedTracks.map((track) =>
            track.id === id && duration > 0 ? { ...track, duration } : track,
          ),
        })),
      toggleFavorite: (id) =>
        set((state) => ({
          favorites: state.favorites.includes(id)
            ? state.favorites.filter((item) => item !== id)
            : [...state.favorites, id],
        })),
      markRecent: (id) =>
        set((state) => ({
          recent: [
            { id, playedAt: Date.now() },
            ...state.recent.filter((item) => item.id !== id),
          ].slice(0, 12),
        })),
      addMeditationRecord: (record) =>
        set((state) => ({ meditationRecords: [record, ...state.meditationRecords] })),
      updateSettings: (patch) =>
        set((state) => ({ settings: { ...state.settings, ...patch } })),
      updateBreathing: (patch) =>
        set((state) => ({
          settings: { ...state.settings, breathing: { ...state.settings.breathing, ...patch } },
        })),
      resetAll: () =>
        set({
          importedTracks: [],
          favorites: [],
          recent: [],
          meditationRecords: [],
          settings: defaultSettings,
        }),
      restoreState: (incoming) =>
        set((state) => ({
          importedTracks: incoming.importedTracks ?? [],
          favorites: incoming.favorites ?? [],
          recent: incoming.recent ?? [],
          meditationRecords: incoming.meditationRecords ?? [],
          settings: incoming.settings
            ? {
                ...defaultSettings,
                ...incoming.settings,
                breathing: normalizeBreathing(incoming.settings.breathing),
                language: incoming.settings.language ?? state.settings.language,
                monthlyGoals: resolveMonthlyGoals(incoming.settings.monthlyGoals),
              }
            : state.settings,
        })),
    }),
    {
      name: 'still-local-v1',
      storage: createJSONStorage(() => AsyncStorage),
      version: 8,
      migrate: (persisted, version) => {
        const cleaned = { ...(persisted as Record<string, unknown>) };
        // Bilibili links were removed; drop them from older persisted state.
        delete cleaned.bilibiliLinks;
        const next = cleaned as Partial<StillState>;
        if (version < 5) {
          // Installs from before onboarding existed already know the app;
          // let them open straight into Home instead of showing it to them.
          next.hasCompletedOnboarding = true;
        }
        if (!next.settings) return next as StillState;
        let settings = next.settings;
        if (version < 6 && settings.volume === 0.7) {
          // 0.7 was the old hard-coded default and the web build felt quiet,
          // so lift those installs to the new default. Any other value is a
          // deliberate choice and is kept untouched.
          settings = { ...settings, volume: 0.85 };
        }
        if (version < 2 && !settings.themePreference) {
          // Everyone who had the old Dark mode switch keeps the look they chose.
          settings = {
            ...settings,
            themePreference: settings.darkMode ? 'dark' : 'light',
          };
        }
        if (!settings.language) {
          // Existing installs follow the device language until they choose one.
          settings = { ...settings, language: 'system' };
        }
        if (version < 7) {
          // Custom inhale/hold/exhale values were replaced by three fixed
          // presets; snap older choices to the closest rhythm.
          settings = { ...settings, breathing: normalizeBreathing(settings.breathing) };
        }
        if (version < 8) {
          // Monthly rings used fixed goals before they became a preference.
          settings = { ...settings, monthlyGoals: defaultMonthlyGoals };
        }
        return { ...next, settings } as StillState;
      },
    },
  ),
);

export { defaultSettings };
