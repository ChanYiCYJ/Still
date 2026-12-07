import assert from 'node:assert/strict';
import test from 'node:test';
import { defaultMonthlyGoals, monthlyGoalProgress, resolveMonthlyGoals } from './goals';

test('progress is clamped between 0 and 1', () => {
  assert.equal(monthlyGoalProgress(0, 600), 0);
  assert.equal(monthlyGoalProgress(300, 600), 0.5);
  assert.equal(monthlyGoalProgress(600, 600), 1);
  assert.equal(monthlyGoalProgress(1200, 600), 1);
  assert.equal(monthlyGoalProgress(-30, 600), 0);
});

test('progress never returns NaN for unusable goals or values', () => {
  assert.equal(monthlyGoalProgress(120, 0), 0);
  assert.equal(monthlyGoalProgress(120, -10), 0);
  assert.equal(monthlyGoalProgress(Number.NaN, 600), 0);
  assert.equal(monthlyGoalProgress(120, Number.NaN), 0);
  assert.equal(monthlyGoalProgress(Number.POSITIVE_INFINITY, 600), 0);
});

test('goals fall back to defaults and accept positive overrides', () => {
  assert.deepEqual(resolveMonthlyGoals(), defaultMonthlyGoals);
  assert.deepEqual(resolveMonthlyGoals({ minutes: 900 }), {
    ...defaultMonthlyGoals,
    minutes: 900,
  });
  assert.deepEqual(resolveMonthlyGoals({ sessions: 0, days: -2 }), defaultMonthlyGoals);
});
