import { REGIONS } from '../constants/codes.js';
import { PawIcon } from './Logo.jsx';

// 16개 시·도를 실제 위치와 비슷하게 놓은 칸 지도(열, 행)
const TILES = {
  incheon: [0, 0],
  seoul: [1, 0],
  gyeonggi: [2, 0],
  gangwon: [3, 0],
  chungnam: [0, 1],
  sejong: [1, 1],
  chungbuk: [2, 1],
  gyeongbuk: [3, 1],
  jeonbuk: [0, 2],
  daejeon: [1, 2],
  daegu: [2, 2],
  ulsan: [3, 2],
  jeonnam_gwangju: [0, 3],
  gyeongnam: [2, 3],
  busan: [3, 3],
  jeju: [0, 4],
};

export const BADGES = [
  { name: '첫 발자국', rule: '앨범 1개', ok: (s) => s.albums >= 1 },
  { name: '꾸준한 여행자', rule: '앨범 5개', ok: (s) => s.albums >= 5 },
  { name: '세 지역 탐험', rule: '시·도 3곳', ok: (s) => s.regions >= 3 },
  { name: '전국 절반', rule: '시·도 8곳', ok: (s) => s.regions >= 8 },
  { name: '제주 도장', rule: '제주 다녀오기', ok: (s) => s.counts.jeju > 0 },
  { name: '별 다섯 개', rule: '별점 5점 앨범', ok: (s) => s.fiveStar },
];

export function footprintStats(records) {
  const counts = {};
  for (const r of records) counts[r.region] = (counts[r.region] ?? 0) + 1;
  return {
    counts,
    albums: records.length,
    regions: Object.keys(counts).filter((k) => REGIONS[k]).length,
    fiveStar: records.some((r) => r.rating === 5),
  };
}

// 마이페이지의 "내 발자국 지도": 다녀온 시·도에 도장. 도장 칸을 누르면 onRegion(code)
export default function FootprintMap({ records, onRegion }) {
  const stats = footprintStats(records);
  const total = Object.keys(REGIONS).length;
  return (
    <section className="space-y-3">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-lg font-semibold">내 발자국 지도</h2>
        <p className="text-sm text-gray-600">
          {total}개 시·도 중 <b className="text-primary">{stats.regions}곳</b>
        </p>
      </div>
      <div
        className="h-2 overflow-hidden rounded-full bg-gray-100"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={stats.regions}
        aria-label="다녀온 시·도"
      >
        <div className="h-full bg-primary" style={{ width: `${(stats.regions / total) * 100}%` }} />
      </div>
      <ul className="grid grid-cols-4 gap-1.5">
        {Object.entries(TILES).map(([code, [col, row]]) => {
          const n = stats.counts[code] ?? 0;
          const tile =
            'relative flex h-12 w-full flex-col items-center justify-center rounded-lg text-xs';
          return (
            <li key={code} style={{ gridColumn: col + 1, gridRow: row + 1 }}>
              {n > 0 ? (
                <button
                  type="button"
                  onClick={() => onRegion(code)}
                  aria-label={`${REGIONS[code]} 앨범 ${n}개 보기`}
                  className={`${tile} bg-primary text-white hover:brightness-110`}
                >
                  <PawIcon className="size-4 fill-white/90" />
                  <span className="font-medium">{REGIONS[code]}</span>
                  {n > 1 && <span className="absolute top-1 right-1.5 text-[11px]">{n}</span>}
                </button>
              ) : (
                <div className={`${tile} bg-gray-100 text-gray-500`}>
                  <span className="font-medium">{REGIONS[code]}</span>
                  <span className="sr-only"> 아직 안 감</span>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

// 앨범 수·지역 수로 받는 배지(마이페이지에서 눌러야 펼쳐짐)
export function FootprintBadges({ records }) {
  const stats = footprintStats(records);
  return (
    <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {BADGES.map((b) => {
        const ok = b.ok(stats);
        return (
          <li
            key={b.name}
            className={`flex flex-col items-center gap-1 rounded-xl border p-3 text-center ${
              ok ? 'border-accent bg-accent/10' : 'border-gray-200 bg-gray-50 text-gray-400'
            }`}
          >
            <PawIcon className={`size-7 ${ok ? 'fill-accent' : 'fill-gray-300'}`} />
            <span className={`text-sm font-semibold ${ok ? 'text-gray-900' : ''}`}>{b.name}</span>
            <span className="text-xs">{ok ? '받았어요' : b.rule}</span>
          </li>
        );
      })}
    </ul>
  );
}
