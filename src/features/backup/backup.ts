import type { AudioTrack, RecentEntry } from '../audio/types';
import type { MeditationRecord } from '../calendar/types';
import type { StillSettings } from '../../store/useStillStore';
import { tNow } from '../../i18n';
import type { LanguagePreference } from '../../i18n/types';

export const BACKUP_SCHEMA_VERSION = 1;
export const BACKUP_APP_ID = 'still';

export type BackupData = {
  importedTracks: AudioTrack[];
  favorites: string[];
  recent: RecentEntry[];
  meditationRecords: MeditationRecord[];
  settings: StillSettings;
};

export type BackupFile = {
  app: typeof BACKUP_APP_ID;
  schemaVersion: number;
  exportedAt: string;
  appVersion: string;
  data: BackupData;
};

export type BackupSummary = {
  audioFiles: number;
  favorites: number;
  sessions: number;
  activeDays: number;
  exportedAt: string;
};

export type ParseResult =
  | { ok: true; backup: BackupFile; summary: BackupSummary; warnings: string[] }
  | { ok: false; error: string };

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isFiniteNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);

const isText = (value: unknown): value is string => typeof value === 'string' && value.length > 0;

function asArray(value: unknown): unknown[] | null {
  return Array.isArray(value) ? value : null;
}

function keepTracks(value: unknown): AudioTrack[] {
  const list = asArray(value);
  if (!list) return [];
  return list.filter((item): item is AudioTrack => {
    if (!isObject(item)) return false;
    return isText(item.id) && isText(item.title) && isText(item.origin) && isFiniteNumber(item.addedAt);
  });
}

function keepRecent(value: unknown): RecentEntry[] {
  const list = asArray(value);
  if (!list) return [];
  return list
    .filter((item): item is RecentEntry => isObject(item) && isText(item.id) && isFiniteNumber(item.playedAt))
    .sort((a, b) => b.playedAt - a.playedAt)
    .slice(0, 12);
}

function keepFavorites(value: unknown): string[] {
  const list = asArray(value);
  if (!list) return [];
  return [...new Set(list.filter(isText))];
}

function keepRecords(value: unknown): MeditationRecord[] {
  const list = asArray(value);
  if (!list) return [];
  return list.filter((item): item is MeditationRecord => {
    if (!isObject(item)) return false;
    return (
      isText(item.id) &&
      isText(item.dayKey) &&
      isText(item.title) &&
      isText(item.source) &&
      isFiniteNumber(item.startedAt) &&
      isFiniteNumber(item.endedAt) &&
      isFiniteNumber(item.durationSeconds)
    );
  });
}

function keepSettings(value: unknown, fallback: StillSettings): StillSettings {
  if (!isObject(value)) return fallback;
  const breathing = isObject(value.breathing) ? value.breathing : {};
  const preference = value.themePreference;
  return {
    defaultMinutes: isFiniteNumber(value.defaultMinutes) && value.defaultMinutes > 0 ? value.defaultMinutes : fallback.defaultMinutes,
    breathing: {
      inhale: isFiniteNumber(breathing.inhale) ? breathing.inhale : fallback.breathing.inhale,
      hold: isFiniteNumber(breathing.hold) ? breathing.hold : fallback.breathing.hold,
      exhale: isFiniteNumber(breathing.exhale) ? breathing.exhale : fallback.breathing.exhale,
    },
    volume: isFiniteNumber(value.volume) ? Math.min(1, Math.max(0, value.volume)) : fallback.volume,
    loop: typeof value.loop === 'boolean' ? value.loop : fallback.loop,
    darkMode: typeof value.darkMode === 'boolean' ? value.darkMode : fallback.darkMode,
    themePreference: preference === 'system' || preference === 'light' || preference === 'dark'
      ? preference
      : fallback.themePreference,
    notifications: typeof value.notifications === 'boolean' ? value.notifications : fallback.notifications,
    language: isLanguagePreference(value.language) ? value.language : fallback.language,
  };
}

function isLanguagePreference(value: unknown): value is LanguagePreference {
  return value === 'system' || value === 'en' || value === 'zh-CN' || value === 'zh-TW';
}

export function summarizeBackup(data: BackupData): BackupSummary {
  return {
    audioFiles: data.importedTracks.length,
    favorites: data.favorites.length,
    sessions: data.meditationRecords.length,
    activeDays: new Set(data.meditationRecords.map((record) => record.dayKey)).size,
    exportedAt: '',
  };
}

export function createBackupFile(data: BackupData, appVersion: string, now = new Date()): BackupFile {
  return {
    app: BACKUP_APP_ID,
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt: now.toISOString(),
    appVersion,
    data,
  };
}

export function backupFileName(now = new Date()): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `still-backup-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}.json`;
}

export function parseBackup(raw: string, fallbackSettings: StillSettings): ParseResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: false, error: tNow('backup.invalidJson') };
  }
  if (!isObject(parsed)) return { ok: false, error: tNow('backup.notStill') };
  if (parsed.app !== undefined && parsed.app !== BACKUP_APP_ID) {
    return { ok: false, error: tNow('backup.otherApp') };
  }
  if (!isFiniteNumber(parsed.schemaVersion)) {
    return { ok: false, error: tNow('backup.missingVersion') };
  }
  if (parsed.schemaVersion > BACKUP_SCHEMA_VERSION) {
    return { ok: false, error: tNow('backup.newerVersion') };
  }
  if (!isObject(parsed.data)) {
    return { ok: false, error: tNow('backup.noData') };
  }

  const data = parsed.data;
  const warnings: string[] = [];
  const hasAnyData = ['importedTracks', 'favorites', 'recent', 'meditationRecords', 'settings']
    .some((key) => data[key] !== undefined);
  if (!hasAnyData) return { ok: false, error: tNow('backup.noData') };

  const normalized: BackupData = {
    importedTracks: keepTracks(data.importedTracks),
    favorites: keepFavorites(data.favorites),
    recent: keepRecent(data.recent),
    meditationRecords: keepRecords(data.meditationRecords),
    settings: keepSettings(data.settings, fallbackSettings),
  };

  if (Array.isArray(data.importedTracks) && normalized.importedTracks.length < data.importedTracks.length) {
    warnings.push(tNow('backup.skippedAudio'));
  }
  if (Array.isArray(data.meditationRecords) && normalized.meditationRecords.length < data.meditationRecords.length) {
    warnings.push(tNow('backup.skippedRecords'));
  }

  const summary: BackupSummary = {
    ...summarizeBackup(normalized),
    exportedAt: typeof parsed.exportedAt === 'string' ? parsed.exportedAt : '',
  };

  return {
    ok: true,
    backup: {
      app: BACKUP_APP_ID,
      schemaVersion: parsed.schemaVersion,
      exportedAt: typeof parsed.exportedAt === 'string' ? parsed.exportedAt : new Date().toISOString(),
      appVersion: typeof parsed.appVersion === 'string' ? parsed.appVersion : 'unknown',
      data: normalized,
    },
    summary,
    warnings,
  };
}
