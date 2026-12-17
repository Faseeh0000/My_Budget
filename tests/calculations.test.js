import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateBudgetPercentage,
  calculateRemainingBudget,
  getBudgetWarnings,
  getWeekStartMonday,
} from '../src/utils/calculations.js';
import { parseDate, parseMonth } from '../src/utils/dates.js';

describe('financial calculations', () => {
  it('handles zero budget and overspending without hiding negative balances', () => {
    assert.equal(calculateBudgetPercentage(0, 250), 0);
    assert.equal(calculateBudgetPercentage(100, 125), 125);
    assert.equal(calculateRemainingBudget(100, 125), -25);
    assert.deepEqual(getBudgetWarnings(100), [75, 90, 100]);
  });

  it('uses Monday as the start of a week', () => {
    assert.equal(getWeekStartMonday(new Date('2026-12-13T15:00:00.000Z')).toISOString(), '2026-12-07T00:00:00.000Z');
    assert.equal(getWeekStartMonday(new Date('2026-12-14T00:00:00.000Z')).toISOString(), '2026-12-14T00:00:00.000Z');
  });

  it('creates UTC calendar month boundaries and rejects invalid dates', () => {
    const { start, end } = parseMonth('2026-12');
    assert.equal(start.toISOString(), '2026-12-01T00:00:00.000Z');
    assert.equal(end.toISOString(), '2027-01-01T00:00:00.000Z');
    assert.throws(() => parseMonth('2026-13'), /YYYY-MM/);
    assert.throws(() => parseDate('2026-02-30'), /invalid/i);
  });
});
