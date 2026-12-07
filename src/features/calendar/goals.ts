export type MonthlyGoals = {
  minutes: number;
  sessions: number;
  days: number;
};

/**
 * Defaults for a calm, realistic month. Kept in one place so a future
 * settings screen can pass user-defined goals without touching the card.
 */
export const defaultMonthlyGoals: MonthlyGoals = {
  minutes: 600,
  sessions: 30,
  days: 20,
};

/** Progress for one ring: clamped to 0..1, safe for missing or bad inputs. */
export function monthlyGoalProgress(value: number, goal: number) {
  if (!Number.isFinite(value) || !Number.isFinite(goal) || goal <= 0) return 0;
  return Math.min(1, Math.max(0, value / goal));
}

/** Merge optional overrides with the defaults, ignoring unusable values. */
export function resolveMonthlyGoals(overrides?: Partial<MonthlyGoals>): MonthlyGoals {
  const goals: MonthlyGoals = { ...defaultMonthlyGoals };
  if (!overrides) return goals;
  (Object.keys(defaultMonthlyGoals) as (keyof MonthlyGoals)[]).forEach((key) => {
    const candidate = overrides[key];
    if (typeof candidate === 'number' && Number.isFinite(candidate) && candidate > 0) {
      goals[key] = candidate;
    }
  });
  return goals;
}
