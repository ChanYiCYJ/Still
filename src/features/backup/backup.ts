import type { AudioCategory, AudioTrack, RecentEntry } from '../audio/types';
import type { MeditationRecord, MeditationSource } from '../calendar/types';
import { resolveMonthlyGoals } from '../calendar/goals';
import type { StillSettings } from '../../store/useStillStore';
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

export type BackupErrorKey =
  | 'backup.invalidJson'
  | 'backup.notStill'
  | 'backup.otherApp'
  | 'backup.missingVersion'
  | 'backup.newerVersion'
  | 'backup.noData';

export type BackupWarning = { key: 'backup.skippedAudio' | 'backup.skippedRecords' };

export type ParseResult =
  | { ok: true; backup: BackupFile; summary: BackupSummary; warnings: BackupWarning[] }
  | { ok: false; errorKey: BackupErrorKey };

const AUDIO_CATEGORIES: AudioCategory[] = [
  'Calm',
  'Sleep',
  'Focus',
  'Breathing',
  'Nature',
  'Noise',
  'Ambience',
  'My Music',
];

const MEDITATION_SOURCES: MeditationSource[] = ['builtin', 'local', 'free', 'breathing'];

const dayKeyPattern = /^\d{4}-\d{2}-\d{2}$/;
const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isFiniteNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);

const isText = (value: unknown): value is string => typeof value === 'string' && value.length > 0;

function asArray(value: unknown): unknown[] | null {
  return Array.isArray(value) ? value : null;
}

/** Verifies the day key is a real local calendar date, not just shaped right. */
function isDayKey(value: unknown): value is string {
  if (!isText(value) || !dayKeyPattern.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day, 12);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

/**
 * Restored tracks are always local imports: built-in sounds ship with the app
 * and must never be duplicated from a backup. Identity, duration and import
 * time are required; presentational fields are normalized so a damaged label
 * never causes a still-playable file to be discarded.
 */
function keepTracks(value: unknown): AudioTrack[] {
  const list = asArray(value);
  if (!list) return [];
  const seen = new Set<string>();
  const tracks: AudioTrack[] = [];
  for (const item of list) {
    if (!isObject(item)) continue;
    if (item.origin !== 'local') continue;
    if (!isText(item.id) || !isText(item.title)) continue;
    if (!isFiniteNumber(item.duration) || item.duration < 0) continue;
    if (!isFiniteNumber(item.addedAt)) continue;
    if (seen.has(item.id)) continue;
    seen.add(item.id);
    tracks.push({
      id: item.id,
      title: item.title,
      description: typeof item.description === 'string' ? item.description : '',
      category: AUDIO_CATEGORIES.includes(item.category as AudioCategory)
        ? item.category as AudioCategory
        : 'My Music',
      origin: 'local',
      duration: item.duration,
      addedAt: item.addedAt,
      mediaKind: item.mediaKind === 'video' ? 'video' : item.mediaKind === 'audio' ? 'audio' : undefined,
      uri: isText(item.uri) ? item.uri : undefined,
      fileName: isText(item.fileName) ? item.fileName : undefined,
      mimeType: isText(item.mimeType) ? item.mimeType : undefined,
      size: isFiniteNumber(item.size) ? item.size : undefined,
      cover: isText(item.cover) ? item.cover : undefined,
      author: typeof item.author === 'string' ? item.author : undefined,
    });
  }
  return tracks;
}

function keepRecent(value: unknown): RecentEntry[] {
  const list = asArray(value);
  if (!list) return [];
  const seen = new Set<string>();
  const entries: RecentEntry[] = [];
  for (const item of list) {
    if (!isObject(item) || !isText(item.id) || !isFiniteNumber(item.playedAt)) continue;
    if (seen.has(item.id)) continue;
    seen.add(item.id);
    entries.push({ id: item.id, playedAt: item.playedAt });
  }
  return entries.sort((a, b) => b.playedAt - a.playedAt).slice(0, 12);
}

function keepFavorites(value: unknown): string[] {
  const list = asArray(value);
  if (!list) return [];
  return [...new Set(list.filter(isText))];
}

/**
 * Calendar records are rejected when they could corrupt the totals: an
 * unparseable day key, a negative duration or an end before the start.
 */
function keepRecords(value: unknown): MeditationRecord[] {
  const list = asArray(value);
  if (!list) return [];
  const seen = new Set<string>();
  const records: MeditationRecord[] = [];
  for (const item of list) {
    if (!isObject(item)) continue;
    if (!isText(item.id) || seen.has(item.id)) continue;
    if (!isText(item.title)) continue;
    if (!isDayKey(item.dayKey)) continue;
    if (!MEDITATION_SOURCES.includes(item.source as MeditationSource)) continue;
    if (!isFiniteNumber(item.startedAt) || !isFiniteNumber(item.endedAt)) continue;
    if (!isFiniteNumber(item.durationSeconds) || item.durationSeconds <= 0) continue;
    if (item.endedAt < item.startedAt) continue;
    seen.add(item.id);
    records.push({
      id: item.id,
      dayKey: item.dayKey,
      startedAt: item.startedAt,
      endedAt: item.endedAt,
      durationSeconds: Math.floor(item.durationSeconds),
      title: item.title,
      source: item.source as MeditationSource,
    });
  }
  return records.sort((a, b) => b.startedAt - a.startedAt);
}

function keepSettings(value: unknown, fallback: StillSettings): StillSettings {
  if (!isObject(value)) return fallback;
  const breathing = isObject(value.breathing) ? value.breathing : {};
  const preference = value.themePreference;
  const defaultMinutes = isFiniteNumber(value.defaultMinutes) && value.defaultMinutes > 0
    ? Math.min(180, Math.max(1, Math.round(value.defaultMinutes)))
    : fallback.defaultMinutes;
  return {
    defaultMinutes,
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
    monthlyGoals: resolveMonthlyGoals(isObject(value.monthlyGoals) ? value.monthlyGoals : undefined),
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
    return { ok: false, errorKey: 'backup.invalidJson' };
  }
  if (!isObject(parsed)) return { ok: false, errorKey: 'backup.notStill' };
  if (parsed.app !== undefined && parsed.app !== BACKUP_APP_ID) {
    return { ok: false, errorKey: 'backup.otherApp' };
  }
  if (!isFiniteNumber(parsed.schemaVersion)) {
    return { ok: false, errorKey: 'backup.missingVersion' };
  }
  if (parsed.schemaVersion > BACKUP_SCHEMA_VERSION) {
    return { ok: false, errorKey: 'backup.newerVersion' };
  }
  if (!isObject(parsed.data)) {
    return { ok: false, errorKey: 'backup.noData' };
  }

  const data = parsed.data;
  const warnings: BackupWarning[] = [];
  // A backup that only carries settings would silently wipe the library, so a
  // real collection must be present (empty arrays from a new install are fine).
  const hasCollection = ['importedTracks', 'favorites', 'recent', 'meditationRecords']
    .some((key) => Array.isArray(data[key]));
  if (!hasCollection) return { ok: false, errorKey: 'backup.noData' };

  const normalized: BackupData = {
    importedTracks: keepTracks(data.importedTracks),
    favorites: keepFavorites(data.favorites),
    recent: keepRecent(data.recent),
    meditationRecords: keepRecords(data.meditationRecords),
    settings: keepSettings(data.settings, fallbackSettings),
  };

  if (Array.isArray(data.importedTracks) && normalized.importedTracks.length < data.importedTracks.length) {
    warnings.push({ key: 'backup.skippedAudio' });
  }
  if (Array.isArray(data.meditationRecords) && normalized.meditationRecords.length < data.meditationRecords.length) {
    warnings.push({ key: 'backup.skippedRecords' });
  }

  const exportedAt = typeof parsed.exportedAt === 'string' && !Number.isNaN(Date.parse(parsed.exportedAt))
    ? parsed.exportedAt
    : '';
  const summary: BackupSummary = {
    ...summarizeBackup(normalized),
    exportedAt,
  };

  return {
    ok: true,
    backup: {
      app: BACKUP_APP_ID,
      schemaVersion: parsed.schemaVersion,
      exportedAt: exportedAt || new Date().toISOString(),
      appVersion: typeof parsed.appVersion === 'string' ? parsed.appVersion : 'unknown',
      data: normalized,
    },
    summary,
    warnings,
  };
}

/**
 * Drops favorites and recent entries that point at tracks which do not exist
 * in this app build or this backup. Built-in ids are supplied by the caller.
 */
export function pruneTrackReferences(data: BackupData, knownIds: ReadonlySet<string>): BackupData {
  const favorites = data.favorites.filter((id) => knownIds.has(id));
  const recent = data.recent.filter((entry) => knownIds.has(entry.id));
  if (favorites.length === data.favorites.length && recent.length === data.recent.length) return data;
  return { ...data, favorites, recent };
}

/**
 * A JSON backup carries audio metadata but never the audio itself. On another
 * device (or after the browser cleared IndexedDB) the files are gone, so those
 * tracks are removed from the restored set instead of appearing playable.
 * Favorites and recent entries that pointed at them are pruned with them.
 */
export function restrictToAvailableTracks(
  data: BackupData,
  availableIds: ReadonlySet<string>,
): { data: BackupData; droppedIds: string[] } {
  const droppedIds = data.importedTracks
    .filter((track) => !availableIds.has(track.id))
    .map((track) => track.id);
  if (!droppedIds.length) return { data, droppedIds };
  const dropped = new Set(droppedIds);
  return {
    data: {
      ...data,
      importedTracks: data.importedTracks.filter((track) => availableIds.has(track.id)),
      favorites: data.favorites.filter((id) => !dropped.has(id)),
      recent: data.recent.filter((entry) => !dropped.has(entry.id)),
    },
    droppedIds,
  };
}
