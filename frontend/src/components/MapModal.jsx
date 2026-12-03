import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';

// 화면 안 지도 팝업: 여행지·맛집·숙소 위치를 한 지도에. 지도 키가 필요 없는 OpenStreetMap 타일을 직접 깐다(패키지 없음).
// shortcut: OSM 공개 타일은 소량 사용만 허용. 사용자가 많아지면 카카오 지도 SDK(VITE_KAKAO_MAP_KEY)로 바꾼다
const TILE = 256;
const MIN_Z = 5;
const MAX_Z = 18;

// 위경도 → 줌 z에서의 세계 픽셀 좌표(Web Mercator)
export function project(lat, lng, z) {
  const scale = TILE * 2 ** z;
  const s = Math.sin((lat * Math.PI) / 180);
  return {
    x: ((lng + 180) / 360) * scale,
    y: (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * scale,
  };
}

// 모든 점이 여백을 두고 들어가는 가장 큰 줌과 그 중심
export function fitView(points, width, height, pad = 48) {
  if (!points.length) return null;
  for (let z = 16; z > MIN_Z; z--) {
    const p = points.map((m) => project(m.lat, m.lng, z));
    const xs = p.map((q) => q.x);
    const ys = p.map((q) => q.y);
    if (
      Math.max(...xs) - Math.min(...xs) <= width - pad * 2 &&
      Math.max(...ys) - Math.min(...ys) <= height - pad * 2
    ) {
      return {
        z,
        x: (Math.max(...xs) + Math.min(...xs)) / 2,
        y: (Math.max(...ys) + Math.min(...ys)) / 2,
      };
    }
  }
  const c = project(points[0].lat, points[0].lng, MIN_Z);
  return { z: MIN_Z, ...c };
}

const KIND = {
  place: { label: '여행지', dot: 'bg-primary' },
  restaurant: { label: '맛집', dot: 'bg-accent' },
  stay: { label: '숙소', dot: 'bg-gray-700' },
};

export default function MapModal({ title, markers, onClose }) {
  const box = useRef(null);
  const closeButton = useRef(null);
  const drag = useRef(null);
  const [size, setSize] = useState(null);
  const [view, setView] = useState(null); // { z, x, y }: 화면 가운데의 세계 픽셀

  useEffect(() => {
    closeButton.current?.focus();
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  // 사용자가 팝업 크기를 바꾸면 지도도 다시 깐다
  useEffect(() => {
    const el = box.current;
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setSize({ width, height });
      setView((v) => v ?? fitView(markers, width, height));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [markers]);

  // (ax, ay): 확대·축소해도 제자리에 두는 점의 화면 가운데 기준 위치. 버튼은 가운데, 휠은 마우스 위치
  function zoom(delta, ax = 0, ay = 0) {
    setView((v) => {
      if (!v) return v; // 첫 크기를 재기 전
      const z = Math.min(MAX_Z, Math.max(MIN_Z, v.z + delta));
      const k = 2 ** (z - v.z);
      return { z, x: (v.x + ax) * k - ax, y: (v.y + ay) * k - ay };
    });
  }

  // 마우스 휠로 확대·축소. React onWheel은 passive라 뒤 페이지 스크롤을 막지 못해 직접 붙인다
  useEffect(() => {
    const el = box.current;
    let sum = 0; // 터치패드는 조금씩 여러 번 오므로 한 칸(100)만큼 모이면 한 단계
    const onWheel = (e) => {
      e.preventDefault();
      sum += e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY;
      if (Math.abs(sum) < 100) return;
      const r = el.getBoundingClientRect();
      zoom(sum < 0 ? 1 : -1, e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2);
      sum = 0;
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  const tiles = [];
  const pins = [];
  if (size && view) {
    const left = view.x - size.width / 2;
    const top = view.y - size.height / 2;
    const n = 2 ** view.z;
    for (let ty = Math.floor(top / TILE); ty <= Math.floor((top + size.height) / TILE); ty++) {
      if (ty < 0 || ty >= n) continue;
      for (let tx = Math.floor(left / TILE); tx <= Math.floor((left + size.width) / TILE); tx++) {
        const wx = ((tx % n) + n) % n;
        tiles.push({
          key: `${view.z}/${tx}/${ty}`,
          src: `https://tile.openstreetmap.org/${view.z}/${wx}/${ty}.png`,
          x: tx * TILE - left,
          y: ty * TILE - top,
        });
      }
    }
    for (const m of markers) {
      const p = project(m.lat, m.lng, view.z);
      pins.push({ ...m, x: p.x - left, y: p.y - top });
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-3"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`${title} 지도`}
        className="flex h-[min(560px,85vh)] w-[min(760px,95vw)] min-h-72 min-w-72 max-h-[95vh] max-w-[98vw] resize flex-col overflow-hidden rounded-2xl bg-white shadow-xl"
      >
        <div className="flex items-center justify-between gap-2 border-b border-gray-200 px-3">
          <h2 className="truncate font-semibold">{title} 지도</h2>
          <button
            ref={closeButton}
            type="button"
            onClick={onClose}
            className="min-h-11 shrink-0 rounded-lg px-3 text-sm hover:bg-gray-100"
          >
            닫기
          </button>
        </div>

        <div
          ref={box}
          className="relative flex-1 cursor-grab touch-none overflow-hidden bg-gray-100 select-none active:cursor-grabbing"
          onPointerDown={(e) => {
            if (e.target.closest('button, a')) return; // 확대·축소 버튼·핀 링크는 끌기에서 뺀다(잡으면 클릭이 안 감)
            drag.current = { x: e.clientX, y: e.clientY };
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            if (!drag.current) return;
            const dx = e.clientX - drag.current.x;
            const dy = e.clientY - drag.current.y;
            drag.current = { x: e.clientX, y: e.clientY };
            setView((v) => v && { ...v, x: v.x - dx, y: v.y - dy });
          }}
          onPointerUp={() => (drag.current = null)}
          onPointerCancel={() => (drag.current = null)}
        >
          {tiles.map((t) => (
            <img
              key={t.key}
              src={t.src}
              alt=""
              draggable="false"
              className="absolute max-w-none"
              style={{ left: t.x, top: t.y, width: TILE, height: TILE }}
            />
          ))}
          {pins.map((p) => {
            // href가 있는 핀(추천 결과의 여행지)은 누르면 그 여행지 상세로 간다.
            // 가리키거나 키보드로 고른 핀은 z-10!로 겹친 핀 위로 올린다(인라인 zIndex보다 우선)
            const Pin = p.href ? Link : 'div';
            return (
              <Pin
                key={`${p.kind}-${p.id}`}
                {...(p.href && { to: p.href, draggable: false })}
                className={`group absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center p-1 ${p.href ? 'cursor-pointer rounded hover:z-10! focus-visible:z-10! focus-visible:outline-2 focus-visible:outline-primary' : ''}`}
                style={{ left: p.x, top: p.y, zIndex: p.kind === 'place' ? 2 : 1 }}
              >
                <span
                  className={`size-4 rounded-full border-2 border-white shadow ${KIND[p.kind].dot} ${p.href ? 'group-hover:scale-125 group-focus-visible:scale-125' : ''}`}
                />
                <span
                  className={`mt-0.5 rounded bg-white/90 px-1 text-xs whitespace-nowrap shadow-sm ${p.href ? 'group-hover:text-primary group-hover:underline group-focus-visible:text-primary group-focus-visible:underline' : ''}`}
                >
                  {p.name}
                </span>
              </Pin>
            );
          })}
          <div className="absolute top-2 right-2 z-10 flex flex-col gap-1">
            {[
              [1, '+', '확대'],
              [-1, '−', '축소'],
            ].map(([d, text, label]) => (
              <button
                key={label}
                type="button"
                onClick={() => zoom(d)}
                aria-label={label}
                className="size-11 rounded-lg bg-white text-xl shadow hover:bg-gray-50"
              >
                {text}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 text-xs text-gray-600">
          <span className="flex gap-3">
            {Object.entries(KIND)
              .filter(([kind]) => markers.some((m) => m.kind === kind))
              .map(([, k]) => (
                <span key={k.label} className="flex items-center gap-1">
                  <span className={`size-2.5 rounded-full ${k.dot}`} />
                  {k.label}
                </span>
              ))}
            <span className="text-gray-400">
              끌어서 이동 · 휠로 확대·축소
              {markers.some((m) => m.href) && ' · 핀을 누르면 여행지 정보'} · 오른쪽 아래 모서리로
              크기 조절
            </span>
          </span>
          <a
            href="https://www.openstreetmap.org/copyright"
            target="_blank"
            rel="noopener noreferrer"
            className="underline"
          >
            © OpenStreetMap 기여자
          </a>
        </div>
      </div>
    </div>
  );
}
