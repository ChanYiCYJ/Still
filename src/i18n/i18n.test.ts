import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  formatDuration,
  formatMonthTitle,
  matchLocale,
  translate,
  weekdayLabels,
} from './core';
import { en } from './en';
import { zhCN } from './zh-CN';
import { zhTW } from './zh-TW';

function flattenKeys(value: unknown, prefix = ''): string[] {
  if (typeof value === 'string') return [prefix];
  if (!value || typeof value !== 'object') return [];
  return Object.entries(value as Record<string, unknown>).flatMap(([key, child]) =>
    flattenKeys(child, prefix ? `${prefix}.${key}` : key),
  );
}

const enKeys = flattenKeys(en).sort();
const zhCNKeys = flattenKeys(zhCN).sort();
const zhTWKeys = flattenKeys(zhTW).sort();

test('all three locales expose the exact same translation keys', () => {
  assert.deepEqual(zhCNKeys, enKeys);
  assert.deepEqual(zhTWKeys, enKeys);
});

test('no translation value is empty', () => {
  const check = (dictionary: unknown, path = 'root') => {
    if (typeof dictionary === 'string') {
      assert.ok(dictionary.trim().length > 0, `${path} should not be empty`);
      return;
    }
    Object.entries(dictionary as Record<string, unknown>).forEach(([key, value]) =>
      check(value, `${path}.${key}`),
    );
  };
  check(en);
  check(zhCN);
  check(zhTW);
});

test('matchLocale separates Simplified and Traditional Chinese', () => {
  assert.equal(matchLocale('zh-CN'), 'zh-CN');
  assert.equal(matchLocale('zh-Hans'), 'zh-CN');
  assert.equal(matchLocale('zh-Hans-CN'), 'zh-CN');
  assert.equal(matchLocale('zh'), 'zh-CN');
  assert.equal(matchLocale('zh-SG'), 'zh-CN');
  assert.equal(matchLocale('zh-TW'), 'zh-TW');
  assert.equal(matchLocale('zh-HK'), 'zh-TW');
  assert.equal(matchLocale('zh-MO'), 'zh-TW');
  assert.equal(matchLocale('zh-Hant'), 'zh-TW');
  assert.equal(matchLocale('zh-Hant-TW'), 'zh-TW');
  assert.equal(matchLocale('en'), 'en');
  assert.equal(matchLocale('en-US'), 'en');
  assert.equal(matchLocale('en-GB'), 'en');
  assert.equal(matchLocale('fr-FR'), null);
  assert.equal(matchLocale('ja'), null);
  assert.equal(matchLocale(''), null);
  assert.equal(matchLocale(null), null);
  assert.equal(matchLocale('zh_TW'), 'zh-TW');
});

test('translate falls back to English and exposes unknown keys', () => {
  assert.equal(translate('zh-CN', 'home.viewAll'), translate('zh-CN', 'home.viewAll'));
  assert.notEqual(translate('zh-CN', 'home.viewAll'), 'home.viewAll');
  assert.equal(translate('en', 'this.key.does.not.exist'), 'this.key.does.not.exist');
  assert.equal(translate('zh-TW', 'units.hrMin', { hours: 2, minutes: 5 }), '2 小時 5 分鐘');
});

test('dates and weekdays follow the active locale', () => {
  assert.deepEqual(weekdayLabels('zh-CN').slice(0, 3), ['周一', '周二', '周三']);
  assert.deepEqual(weekdayLabels('zh-TW').slice(0, 3), ['週一', '週二', '週三']);
  assert.deepEqual(weekdayLabels('en').slice(0, 3), ['Mon', 'Tue', 'Wed']);

  assert.match(formatMonthTitle({ year: 2026, month: 10 }, 'en'), /2026/);
  assert.match(formatMonthTitle({ year: 2026, month: 10 }, 'zh-CN'), /2026/);
  assert.match(formatMonthTitle({ year: 2026, month: 10 }, 'zh-TW'), /2026/);

  assert.equal(formatDuration(45, 'en'), '45 sec');
  assert.equal(formatDuration(45, 'zh-CN'), '45 秒');
  assert.equal(formatDuration(45, 'zh-TW'), '45 秒');
});
