import { describe, expect, it } from 'vitest';
import { haversineKm } from '../src/utils/distance.js';

describe('haversineKm', () => {
  it('서울시청–부산시청 약 325km(±5)', () => {
    const km = haversineKm(
      { lat: 37.5663, lng: 126.9779 },
      { lat: 35.1798, lng: 129.075 },
    );
    expect(km).toBeGreaterThanOrEqual(320);
    expect(km).toBeLessThanOrEqual(330);
  });

  it('인접 여행지: 50km 넘는 곳은 빠지고, 없으면 []', () => {
    const origin = { lat: 37.5663, lng: 126.9779 };
    const near = { lat: 37.57, lng: 126.98 };
    const far = { lat: 35.1798, lng: 129.075 };
    const nearby = [near, far]
      .map((p) => ({ ...p, distanceKm: haversineKm(origin, p) }))
      .filter((p) => p.distanceKm <= 50);
    expect(nearby).toHaveLength(1);
    expect(
      [far]
        .map((p) => ({ distanceKm: haversineKm(origin, p) }))
        .filter((p) => p.distanceKm <= 50),
    ).toEqual([]);
  });
});
