import { useState } from 'react';
import { STAY_TYPES } from '../constants/codes.js';
import { formatEstimate, formatRange } from '../utils/format.js';

// 맛집 가격은 1인, 숙소는 객실 요금. 한쪽만 있으면 남은 값으로(db/schema.md 3절 예상 비용과 같은 규칙)
const range = (v) =>
  v && (v.priceMin != null || v.priceMax != null)
    ? { min: v.priceMin ?? v.priceMax, max: v.priceMax ?? v.priceMin }
    : null;

// 상세 API 데이터로 1박 2일 일정을 만든다. 맛집은 가까운 순이라 앞에서부터 쓰고, 모자라면 다시 쓴다
export function buildCourse({ place, restaurants, stays, nearby }) {
  const meal = (i) => restaurants[i] ?? restaurants[0] ?? null;
  const food = (label, time, r) =>
    r && { time, label, name: r.name, detail: r.menu, price: range(r), perPerson: true };
  const days = [
    [
      food('점심', '12:00', meal(0)),
      {
        time: '13:30',
        label: '여행지',
        name: place.name,
        detail: place.hours,
        price: place.fee == null ? null : { min: place.fee, max: place.fee },
        perPerson: true,
      },
      food('저녁', '18:00', meal(1)),
      stays[0] && {
        time: '20:00',
        label: '숙소',
        name: stays[0].name,
        detail: STAY_TYPES[stays[0].type],
        price: range(stays[0]),
        perPerson: false,
      },
    ],
    [
      food('아침', '09:00', meal(2)),
      nearby[0] && {
        time: '10:30',
        label: '함께 가볼 곳',
        name: nearby[0].name,
        detail: `${nearby[0].distanceKm}km`,
        price: null,
        perPerson: true,
      },
    ],
  ]
    .map((day) => day.filter(Boolean))
    .filter((day) => day.length > 0);

  const items = days.flat();
  const sum = (list) =>
    list.reduce((acc, x) => ({ min: acc.min + x.price.min, max: acc.max + x.price.max }), {
      min: 0,
      max: 0,
    });
  return {
    days,
    perPerson: sum(items.filter((x) => x.perPerson && x.price)),
    room: sum(items.filter((x) => !x.perPerson && x.price)),
    hasRoom: items.some((x) => !x.perPerson && x.price),
    missing: items.filter((x) => !x.price && x.label !== '함께 가볼 곳').map((x) => x.label),
  };
}

export default function CourseSection({ data }) {
  const [people, setPeople] = useState(2);
  if (!data.restaurants.length && !data.stays.length) return null;
  const course = buildCourse(data);
  const total = {
    min: course.perPerson.min * people + course.room.min,
    max: course.perPerson.max * people + course.room.max,
  };

  return (
    <div className="space-y-4 rounded-xl border border-gray-200 bg-white p-4">
      <div className="grid gap-4 md:grid-cols-2">
        {course.days.map((day, i) => (
          <ol key={i} className="space-y-2">
            <li className="text-sm font-semibold text-primary">{i + 1}일차</li>
            {day.map((x) => (
              <li key={x.label} className="grid grid-cols-[3.5rem_minmax(0,1fr)] gap-2">
                <span className="text-sm text-gray-500 tabular-nums">{x.time}</span>
                <div className="border-l-2 border-primary/30 pl-3">
                  <p className="text-xs text-gray-500">{x.label}</p>
                  <p className="font-medium">{x.name}</p>
                  <p className="text-sm text-gray-600">
                    {[
                      x.detail,
                      x.price &&
                        (x.price.max === 0
                          ? '무료'
                          : `${x.perPerson ? '1인' : '객실'} ${formatRange(x.price)}`),
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-gray-50 p-3">
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-600">인원</span>
          <button
            type="button"
            onClick={() => setPeople(Math.max(1, people - 1))}
            disabled={people <= 1}
            className="size-11 rounded-lg border border-gray-300 bg-white text-lg disabled:opacity-40"
            aria-label="인원 줄이기"
          >
            −
          </button>
          <span className="w-10 text-center font-semibold" aria-live="polite">
            {people}명
          </span>
          <button
            type="button"
            onClick={() => setPeople(Math.min(8, people + 1))}
            disabled={people >= 8}
            className="size-11 rounded-lg border border-gray-300 bg-white text-lg disabled:opacity-40"
            aria-label="인원 늘리기"
          >
            +
          </button>
        </div>
        <p className="font-semibold">
          총 {formatEstimate(total, course.missing.length > 0)}
          <span className="block text-xs font-normal text-gray-500">
            {[
              [
                course.perPerson.max > 0 && `1인 ${formatRange(course.perPerson)} × ${people}명`,
                course.hasRoom && `객실 1개 ${formatRange(course.room)}`,
              ]
                .filter(Boolean)
                .join(' + '),
              '교통비 제외',
            ]
              .filter(Boolean)
              .join(' · ')}
          </span>
        </p>
      </div>
      {course.missing.length > 0 && (
        <p className="text-sm text-amber-700">
          {course.missing.join('·')} 가격 정보가 없어 총액에서 뺐습니다
        </p>
      )}
    </div>
  );
}
