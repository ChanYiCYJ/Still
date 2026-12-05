import assert from 'node:assert/strict';
import test from 'node:test';
import { MeditationRecorder } from './recording';
import type { MeditationRecord, RecorderContent } from './types';

const content: RecorderContent = { key: 'audio-rain', title: 'Rain', source: 'builtin' };
const initialTime = new Date(2026, 10, 21, 8, 30).getTime();

test('opening a player briefly does not create a meditation record', () => {
  let now = initialTime;
  const records: MeditationRecord[] = [];
  const recorder = new MeditationRecorder(content, (record) => records.push(record), () => now);
  now += 30_000;
  recorder.setActive(true);
  now += 9_999;
  recorder.finish();
  assert.equal(records.length, 0);
});

test('paused time is excluded and finishing twice does not duplicate records', () => {
  let now = initialTime;
  const records: MeditationRecord[] = [];
  const recorder = new MeditationRecorder(content, (record) => records.push(record), () => now);
  recorder.setActive(true);
  now += 4_000;
  recorder.setActive(false);
  now += 60_000;
  recorder.setActive(true);
  now += 6_000;
  recorder.finish();
  recorder.finish();
  assert.equal(records.length, 1);
  assert.equal(records[0].durationSeconds, 10);
  assert.equal(records[0].startedAt, initialTime);
  assert.equal(records[0].endedAt, initialTime + 70_000);
  assert.equal(records[0].dayKey, '2026-11-21');
});

test('changing audio finalizes the previous content with its own title', () => {
  let now = initialTime;
  const records: MeditationRecord[] = [];
  const recorder = new MeditationRecorder(content, (record) => records.push(record), () => now);
  recorder.setActive(true);
  now += 12_000;
  recorder.setContent({ key: 'audio-ocean', title: 'Ocean', source: 'builtin' });
  recorder.setActive(true);
  now += 11_000;
  recorder.finish();
  assert.deepEqual(records.map((record) => [record.title, record.durationSeconds]), [['Rain', 12], ['Ocean', 11]]);
});
