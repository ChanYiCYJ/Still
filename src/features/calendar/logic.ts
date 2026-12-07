import {
  formatClockTime as localizedClockTime,
  formatDuration,
  formatFullDateTitle,
  formatMonthTitle,
  type Language,
} from '../../i18n/core';
import type { MeditationRecord } from './types';

export type MonthCursor = { year: number; month: number };
export type CalendarCell = { day: number; key: string } | null;

const pad = (value: number) => String(value).padStart(2, '0');

export function dayKeyForDate(date: Date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function dayKeyForParts(year: number, month: number, day: number) {
  return `${year}-${pad(month + 1)}-${pad(day)}`;
}

export function dateFromDayKey(key: string) {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day, 12);
}

export function monthCursorForDate(date: Date): MonthCursor {
  return { year: date.getFullYear(), month: date.getMonth() };
}

export function shiftMonth(cursor: MonthCursor, amount: number): MonthCursor {
  return monthCursorForDate(new Date(cursor.year, cursor.month + amount, 1, 12));
}

export function monthTitle(cursor: MonthCursor, language: Language = 'en') {
  return formatMonthTitle(cursor, language);
}

export function fullDateTitle(key: string, language: Language = 'en') {
  return formatFullDateTitle(key, language);
}

export function buildMonthGrid(cursor: MonthCursor): CalendarCell[] {
  const firstWeekday = (new Date(cursor.year, cursor.month, 1, 12).getDay() + 6) % 7;
  const daysInMonth = new Date(cursor.year, cursor.month + 1, 0, 12).getDate();
  return Array.from({ length: 42 }, (_, index) => {
    const day = index - firstWeekday + 1;
    return day >= 1 && day <= daysInMonth
      ? { day, key: dayKeyForParts(cursor.year, cursor.month, day) }
      : null;
  });
}

export function recordsForDay(records: MeditationRecord[], dayKey: string) {
  return records.filter((record) => record.dayKey === dayKey).sort((a, b) => b.startedAt - a.startedAt);
}

export function recordsForMonth(records: MeditationRecord[], cursor: MonthCursor) {
  const prefix = `${cursor.year}-${pad(cursor.month + 1)}-`;
  return records.filter((record) => record.dayKey.startsWith(prefix));
}

export function summarizeRecords(records: MeditationRecord[]) {
  return {
    sessions: records.length,
    totalSeconds: records.reduce((total, record) => total + record.durationSeconds, 0),
  };
}

/** Month-level totals used by the calendar summary and the month review. */
export function summarizeMonth(records: MeditationRecord[]) {
  const summary = summarizeRecords(records);
  const activeDays = new Set(records.map((record) => record.dayKey)).size;
  const longestSeconds = records.reduce((longest, record) => Math.max(longest, record.durationSeconds), 0);
  const latest = records.reduce<MeditationRecord | null>(
    (best, record) => (best && best.startedAt >= record.startedAt ? best : record),
    null,
  );
  return {
    ...summary,
    activeDays,
    longestSeconds,
    latestDayKey: latest?.dayKey ?? null,
  };
}

export function daysInMonth(cursor: MonthCursor) {
  return new Date(cursor.year, cursor.month + 1, 0, 12).getDate();
}

export function formatStillness(seconds: number, language: Language = 'en') {
  return formatDuration(seconds, language);
}

export function formatClockTime(timestamp: number, language: Language = 'en') {
  return localizedClockTime(timestamp, language);
}
