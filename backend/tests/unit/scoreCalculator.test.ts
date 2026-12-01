import { describe, expect, it } from 'vitest';
import { calculateScore } from '../../src/utils/scoreCalculator';

describe('Quarterly achievement scoring', () => {
  it('keeps missing and invalid actuals unscored', () => {
    const goal = { uom: 'ZERO', target: '0' };
    for (const actual of [null, '', ' ', 'unknown']) {
      expect(calculateScore(goal, { actual })).toBeNull();
    }
    expect(calculateScore(goal, { actual: '0' })).toBe(100);
  });

  it('uses an authorized override even when an actual is unavailable', () => {
    expect(calculateScore({ uom: 'NUMERIC', target: '100' }, { actual: null, overrideScore: 0 })).toBe(0);
  });

  it('applies lower-is-better baseline scoring and the 200% cap', () => {
    const goal = { uom: 'NUMERIC', baseline: 100, target: '50', isLowerBetter: true };
    expect(calculateScore(goal, { actual: '75' })).toBe(50);
    expect(calculateScore(goal, { actual: '0' })).toBe(200);
  });
});
