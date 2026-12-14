import assert from 'node:assert/strict';
import test from 'node:test';
import type { AudioTrack } from '../audio/types';
import { defaultMonthlyGoals } from '../calendar/goals';
import type { MeditationRecord } from '../calendar/types';
import type { StillSettings } from '../../store/useStillStore';
import {
  BACKUP_APP_ID,
  BACKUP_SCHEMA_VERSION,
  backupFileName,
  createBackupFile,
  parseBackup,
  pruneTrackReferences,
  restrictToAvailableTracks,
  type BackupData,
} from './backup';

const fallbackSettings: StillSettings = {
  defaultMinutes: 10,
  breathing: { inhale: 7, hold: 0, exhale: 8 },
  volume: 0.85,
  loop: false,
  darkMode: false,
  themePreference: 'system',
  notifications: false,
  language: 'system',
  monthlyGoals: defaultMonthlyGoals,
};

const track = (overrides: Partial<AudioTrack> = {}): AudioTrack => ({
  id: 'local-1',
  title: 'Rain on the window',
  description: 'From your personal library',
  category: 'My Music',
  origin: 'local',
  duration: 120,
  addedAt: 1_000,
  uri: 'file:///audio/local-1.mp3',
  fileName: 'rain.mp3',
  size: 2048,
  ...overrides,
});

const record = (overrides: Partial<MeditationRecord> = {}): MeditationRecord => ({
  id: 'meditation-1',
  dayKey: '2026-12-01',
  startedAt: 1_000,
  endedAt: 601_000,
  durationSeconds: 600,
  title: 'Rain',
  source: 'builtin',
  ...overrides,
});

const validData = (): BackupData => ({
  importedTracks: [track()],
  favorites: ['local-1', 'builtin-rain'],
  recent: [{ id: 'local-1', playedAt: 5_000 }],
  meditationRecords: [record()],
  settings: fallbackSettings,
});

const wrap = (data: unknown, overrides: Record<string, unknown> = {}) => JSON.stringify({
  app: BACKUP_APP_ID,
  schemaVersion: BACKUP_SCHEMA_VERSION,
  exportedAt: '2026-12-14T08:00:00.000Z',
  appVersion: '2.0.0',
  data,
  ...overrides,
});

test('a Still backup round-trips through JSON without losing data', () => {
  const file = createBackupFile(validData(), '2.0.0', new Date('2026-12-14T08:00:00.000Z'));
  const parsed = parseBackup(JSON.stringify(file), fallbackSettings);
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  assert.equal(parsed.backup.data.importedTracks.length, 1);
  assert.equal(parsed.backup.data.importedTracks[0].id, 'local-1');
  assert.deepEqual(parsed.backup.data.favorites, ['local-1', 'builtin-rain']);
  assert.deepEqual(parsed.backup.data.recent, [{ id: 'local-1', playedAt: 5_000 }]);
  assert.equal(parsed.backup.data.meditationRecords[0].durationSeconds, 600);
  assert.deepEqual(parsed.backup.data.settings, fallbackSettings);
  assert.deepEqual(parsed.warnings, []);
  assert.deepEqual(parsed.summary, {
    audioFiles: 1,
    favorites: 2,
    sessions: 1,
    activeDays: 1,
    exportedAt: '2026-12-14T08:00:00.000Z',
  });
});

test('invalid JSON and files from elsewhere are rejected with a clear reason', () => {
  assert.deepEqual(parseBackup('{not json', fallbackSettings), { ok: false, errorKey: 'backup.invalidJson' });
  assert.deepEqual(parseBackup('[]', fallbackSettings), { ok: false, errorKey: 'backup.notStill' });
  assert.deepEqual(parseBackup(wrap(validData(), { app: 'other' }), fallbackSettings), {
    ok: false,
    errorKey: 'backup.otherApp',
  });
});

test('missing, newer and empty backups are rejected', () => {
  assert.deepEqual(parseBackup(wrap(validData(), { schemaVersion: undefined }), fallbackSettings), {
    ok: false,
    errorKey: 'backup.missingVersion',
  });
  assert.deepEqual(parseBackup(wrap(validData(), { schemaVersion: BACKUP_SCHEMA_VERSION + 1 }), fallbackSettings), {
    ok: false,
    errorKey: 'backup.newerVersion',
  });
  assert.deepEqual(parseBackup(wrap({}), fallbackSettings), { ok: false, errorKey: 'backup.noData' });
  assert.deepEqual(parseBackup(wrap({ settings: fallbackSettings }), fallbackSettings), {
    ok: false,
    errorKey: 'backup.noData',
  });
});

test('incomplete or foreign audio entries are dropped, damaged labels are normalized', () => {
  const parsed = parseBackup(wrap({
    importedTracks: [
      track({ id: 'good' }),
      track({ id: 'builtin-copy', origin: 'builtin' }),
      track({ id: 'no-duration', duration: Number.NaN }),
      track({ id: 'no-title', title: '' }),
      track({ id: 'bad-category', category: 'Podcast' as AudioTrack['category'], description: '' }),
      track({ id: 'good' }),
    ],
    favorites: ['good', 'ghost', 'good'],
  }), fallbackSettings);
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  assert.deepEqual(parsed.backup.data.importedTracks.map((item) => item.id), ['good', 'bad-category']);
  assert.equal(parsed.backup.data.importedTracks[1].category, 'My Music');
  assert.deepEqual(parsed.backup.data.favorites, ['good', 'ghost']);
  assert.deepEqual(parsed.warnings, [{ key: 'backup.skippedAudio' }]);
});

test('records that would corrupt totals are dropped', () => {
  const parsed = parseBackup(wrap({
    meditationRecords: [
      record({ id: 'good' }),
      record({ id: 'bad-day', dayKey: '2026-13-40' }),
      record({ id: 'negative', durationSeconds: -10 }),
      record({ id: 'backwards', startedAt: 2_000, endedAt: 1_000 }),
      record({ id: 'unknown-source', source: 'podcast' as MeditationRecord['source'] }),
      record({ id: 'good' }),
    ],
    settings: fallbackSettings,
  }), fallbackSettings);
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  assert.deepEqual(parsed.backup.data.meditationRecords.map((item) => item.id), ['good']);
  assert.deepEqual(parsed.warnings, [{ key: 'backup.skippedRecords' }]);
});

test('recent entries are deduplicated, sorted and capped at twelve', () => {
  const recent = Array.from({ length: 15 }, (_, index) => ({ id: `track-${index}`, playedAt: index }));
  const parsed = parseBackup(wrap({ recent, settings: fallbackSettings }), fallbackSettings);
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  const entries = parsed.backup.data.recent;
  assert.equal(entries.length, 12);
  assert.equal(entries[0].id, 'track-14');
  assert.equal(entries[11].id, 'track-3');
});

test('restored settings are sanitized and monthly goals fall back to defaults', () => {
  const parsed = parseBackup(wrap({
    importedTracks: [],
    settings: {
      defaultMinutes: 999,
      volume: 4,
      language: 'fr',
      themePreference: 'sepia',
      breathing: { inhale: 4, hold: 0, exhale: 6 },
      monthlyGoals: { minutes: 900, sessions: -1, days: Number.NaN },
    },
  }), fallbackSettings);
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  const settings = parsed.backup.data.settings;
  assert.equal(settings.defaultMinutes, 180);
  assert.equal(settings.volume, 1);
  assert.equal(settings.language, fallbackSettings.language);
  assert.equal(settings.themePreference, fallbackSettings.themePreference);
  assert.deepEqual(settings.monthlyGoals, { ...defaultMonthlyGoals, minutes: 900 });
});

test('tracks whose audio is missing are removed with their favorites and recents', () => {
  const data = validData();
  const { data: pruned, droppedIds } = restrictToAvailableTracks(data, new Set(['builtin-rain']));
  assert.deepEqual(droppedIds, ['local-1']);
  assert.deepEqual(pruned.importedTracks, []);
  assert.deepEqual(pruned.favorites, ['builtin-rain']);
  assert.deepEqual(pruned.recent, []);
  assert.equal(pruned.meditationRecords.length, 1, 'history is kept even when its sound is gone');
});

test('an unchanged restore keeps every track', () => {
  const data = validData();
  const { data: pruned, droppedIds } = restrictToAvailableTracks(data, new Set(['local-1']));
  assert.deepEqual(droppedIds, []);
  assert.equal(pruned, data);
});

test('favorites and recents pointing at missing tracks are pruned', () => {
  const data = {
    ...validData(),
    favorites: ['builtin-rain', 'gone', 'local-1'],
    recent: [{ id: 'gone', playedAt: 1 }, { id: 'builtin-rain', playedAt: 2 }],
  };
  const pruned = pruneTrackReferences(data, new Set(['builtin-rain', 'local-1']));
  assert.deepEqual(pruned.favorites, ['builtin-rain', 'local-1']);
  assert.deepEqual(pruned.recent, [{ id: 'builtin-rain', playedAt: 2 }]);
});

test('an unreadable export date is never rendered as an invalid date', () => {
  const parsed = parseBackup(wrap(validData(), { exportedAt: 'not-a-date' }), fallbackSettings);
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  assert.equal(parsed.summary.exportedAt, '');
  assert.equal(Number.isNaN(Date.parse(parsed.backup.exportedAt)), false);
});

test('backup file names use the local date', () => {
  assert.equal(backupFileName(new Date(2026, 0, 5, 23, 30)), 'still-backup-2026-01-05.json');
});
