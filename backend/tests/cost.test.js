import { describe, expect, it } from 'vitest';
import { estimateCost } from '../src/utils/cost.js';

describe('estimateCost', () => {
  it('정상: perPerson·stay 모두 값', () => {
    const cost = estimateCost(
      { fee: 3000, priceDate: '2026-12-01' },
      [{ priceMin: 9000, priceMax: 12000 }],
      [{ priceMin: 80000, priceMax: 150000 }],
    );
    expect(cost.perPerson).toEqual({ min: 3000 + 9000 * 3, max: 3000 + 12000 * 3 });
    expect(cost.stay).toEqual({ min: 80000, max: 150000 });
    expect(cost.missing).toEqual([]);
    expect(cost.priceDate).toBe('2026-12-01');
  });

  it('숙소 가격 없음 → stay null · missing stay', () => {
    const cost = estimateCost({ fee: 0 }, [{ priceMin: 10000, priceMax: 10000 }], []);
    expect(cost.stay).toBeNull();
    expect(cost.missing).toContain('stay');
  });

  it('입장료 null → 0 계산 · missing fee', () => {
    const cost = estimateCost(
      { fee: null },
      [{ priceMin: 10000, priceMax: 10000 }],
      [{ priceMin: 50000, priceMax: 50000 }],
    );
    expect(cost.perPerson.min).toBe(30000);
    expect(cost.missing).toContain('fee');
  });

  it('맛집 가격 없음 → 식사 0 · missing food', () => {
    const cost = estimateCost({ fee: 1000 }, [], [{ priceMin: 50000, priceMax: 50000 }]);
    expect(cost.perPerson).toEqual({ min: 1000, max: 1000 });
    expect(cost.missing).toContain('food');
  });

  it('한쪽 가격만 있으면 min·max 모두 그 값', () => {
    const cost = estimateCost(
      { fee: 0 },
      [{ priceMin: 9000, priceMax: null }],
      [{ priceMin: null, priceMax: 100000 }],
    );
    expect(cost.perPerson.min).toBe(27000);
    expect(cost.perPerson.max).toBe(27000);
    expect(cost.perPerson.min).toBeLessThanOrEqual(cost.perPerson.max);
    expect(cost.stay).toEqual({ min: 100000, max: 100000 });
  });
});
