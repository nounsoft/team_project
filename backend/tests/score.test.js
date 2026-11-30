import { describe, expect, it } from 'vitest';
import { recommend, scorePlace } from '../src/utils/score.js';

const base = {
  name: '테스트',
  ages: ['20s'],
  purposes: ['photo'],
  companions: ['couple'],
};

describe('scorePlace', () => {
  it('셋 다 일치 6점', () => {
    expect(scorePlace(base, { age: '20s', purpose: 'photo', companion: 'couple' })).toBe(6);
  });
  it('동행 없이 목적·연령대 일치 5점', () => {
    expect(scorePlace(base, { age: '20s', purpose: 'photo' })).toBe(5);
  });
  it('목적만 3점', () => {
    expect(scorePlace(base, { age: '30s', purpose: 'photo' })).toBe(3);
  });
  it('연령대만 2점', () => {
    expect(scorePlace(base, { age: '20s', purpose: 'healing' })).toBe(2);
  });
  it('아무것도 안 맞음 0점', () => {
    expect(scorePlace(base, { age: '30s', purpose: 'healing' })).toBe(0);
  });
});

describe('recommend', () => {
  const places = [
    { _id: '1', name: '가', ages: ['20s'], purposes: ['photo'], companions: [] },
    { _id: '2', name: '나', ages: ['20s'], purposes: ['photo'], companions: [] },
    { _id: '3', name: '다', ages: ['20s'], purposes: ['healing'], companions: [] },
    { _id: '4', name: '라', ages: ['30s'], purposes: ['photo'], companions: [] },
    { _id: '5', name: '마', ages: ['20s'], purposes: ['photo'], companions: [] },
  ];

  it('items가 2곳이면 similar가 채워짐', () => {
    const subset = places.slice(0, 4);
    const { items, similar } = recommend(subset, { age: '20s', purpose: 'photo' });
    expect(items).toHaveLength(2);
    expect(similar.length).toBeGreaterThan(0);
  });

  it('items가 3곳이면 similar []', () => {
    const { items, similar } = recommend(places, { age: '20s', purpose: 'photo' });
    expect(items).toHaveLength(3);
    expect(similar).toEqual([]);
  });

  it('가본 곳 제외·포함', () => {
    const visited = new Set(['1']);
    const excluded = recommend(places, { age: '20s', purpose: 'photo' }, visited, false);
    expect(excluded.items.every((x) => String(x.place._id) !== '1')).toBe(true);
    const included = recommend(places, { age: '20s', purpose: 'photo' }, visited, true);
    expect(included.items.some((x) => String(x.place._id) === '1')).toBe(true);
  });

  it('동점 이름순', () => {
    const { items } = recommend(places, { age: '20s', purpose: 'photo' });
    const names = items.map((x) => x.place.name);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, 'ko')));
  });
});
