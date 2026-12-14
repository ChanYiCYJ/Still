import assert from 'node:assert/strict';
import test from 'node:test';
import { buildMonthGrid, dateFromDayKey, dayKeyForDate, daysInMonth, recordsForDay, recordsForMonth, shiftMonth, summarizeMonth, summarizeRecords } from './logic';
import type { MeditationRecord } from './types';

const record = (id: string, dayKey: string, durationSeconds: number, startedAt: number): MeditationRecord => ({
  id,
  dayKey,
  startedAt,
  endedAt: startedAt + durationSeconds * 1000,
  durationSeconds,
  title: id,
  source: 'builtin',
});

test('calendar grids retain leap days and a stable six-row layout', () => {
  const grid = buildMonthGrid({ year: 2024, month: 1 });
  const days = grid.filter((cell) => cell !== null);
  assert.equal(grid.length, 42);
  assert.equal(days.length, 29);
  assert.equal(days[28]?.key, '2024-02-29');
  assert.equal(grid[3]?.key, '2024-02-01');
});

test('month navigation crosses year boundaries without UTC day shifts', () => {
  assert.deepEqual(shiftMonth({ year: 2026, month: 11 }, 1), { year: 2027, month: 0 });
  assert.deepEqual(shiftMonth({ year: 2026, month: 0 }, -1), { year: 2025, month: 11 });
  const leapDay = dateFromDayKey('2024-02-29');
  assert.equal(dayKeyForDate(leapDay), '2024-02-29');
  assert.equal(leapDay.getHours(), 12);
});

test('daily and monthly queries only summarize their own records', () => {
  const records = [
    record('later', '2026-11-21', 120, 500),
    record('earlier', '2026-11-21', 60, 100),
    record('first', '2026-11-01', 30, 50),
    record('october', '2026-10-31', 90, 25),
  ];
  const day = recordsForDay(records, '2026-11-21');
  const month = recordsForMonth(records, { year: 2026, month: 10 });
  assert.deepEqual(day.map((item) => item.id), ['later', 'earlier']);
  assert.deepEqual(summarizeRecords(day), { sessions: 2, totalSeconds: 180 });
  assert.deepEqual(summarizeRecords(month), { sessions: 3, totalSeconds: 210 });
});

test('month summaries count distinct days, longest session and latest record', () => {
  const records = [
    record('a', '2026-12-01', 600, 1000),
    record('b', '2026-12-01', 300, 9000),
    record('c', '2026-12-05', 1200, 20000),
  ];
  assert.deepEqual(summarizeMonth(records), {
    sessions: 3,
    totalSeconds: 2100,
    activeDays: 2,
    longestSeconds: 1200,
    latestDayKey: '2026-12-05',
  });
  assert.deepEqual(summarizeMonth([]), {
    sessions: 0,
    totalSeconds: 0,
    activeDays: 0,
    longestSeconds: 0,
    latestDayKey: null,
  });
});

test('month lengths and navigation respect leap years and year rollovers', () => {
  assert.equal(daysInMonth({ year: 2024, month: 1 }), 29);
  assert.equal(daysInMonth({ year: 2026, month: 1 }), 28);
  assert.equal(daysInMonth({ year: 2026, month: 11 }), 31);
  assert.deepEqual(shiftMonth({ year: 2027, month: 0 }, -1), { year: 2026, month: 11 });
});

test('day keys stay on the local calendar day at both ends of the clock', () => {
  assert.equal(dayKeyForDate(new Date(2026, 0, 1, 23, 59)), '2026-01-01');
  assert.equal(dayKeyForDate(new Date(2026, 11, 31, 0, 1)), '2026-12-31');
  assert.equal(dateFromDayKey('2024-02-29').getDate(), 29);
  assert.equal(dayKeyForDate(dateFromDayKey('2026-12-31')), '2026-12-31');
});

test('month queries never bleed across a year boundary', () => {
  const records = [record('dec', '2026-12-31', 60, 1), record('jan', '2027-01-01', 60, 2)];
  assert.deepEqual(recordsForMonth(records, { year: 2026, month: 11 }).map((item) => item.id), ['dec']);
  assert.deepEqual(recordsForMonth(records, { year: 2027, month: 0 }).map((item) => item.id), ['jan']);
  assert.deepEqual(recordsForMonth(records, { year: 2026, month: 0 }), []);
});
