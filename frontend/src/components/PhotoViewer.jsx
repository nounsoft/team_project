import { useRef, useState } from 'react';

const arrow =
  'absolute top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-black/50 text-2xl text-white hover:bg-black/70';

// 사진 한 장씩 크게 보고 좌우로 넘긴다(‹ › 버튼, 키보드 ←/→, 손가락으로 밀기). start: 처음 보여 줄 번호
export default function PhotoViewer({ urls, alt, start = 0 }) {
  const [index, setIndex] = useState(start);
  const touchX = useRef(null);
  const go = (step) => setIndex((i) => (i + step + urls.length) % urls.length);

  return (
    <div
      className="relative bg-black outline-none"
      tabIndex={0}
      aria-roledescription="사진 넘겨 보기"
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') go(-1);
        if (e.key === 'ArrowRight') go(1);
      }}
      onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        const dx = e.changedTouches[0].clientX - (touchX.current ?? 0);
        if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
        touchX.current = null;
      }}
    >
      <img
        src={urls[index]}
        alt={`${alt} 사진 ${index + 1}`}
        className="mx-auto h-[65vh] w-full object-contain"
      />
      {urls.length > 1 && (
        <>
          <button
            type="button"
            onClick={() => go(-1)}
            aria-label="이전 사진"
            className={`${arrow} left-2`}
          >
            ‹
          </button>
          <button
            type="button"
            onClick={() => go(1)}
            aria-label="다음 사진"
            className={`${arrow} right-2`}
          >
            ›
          </button>
          <p
            aria-live="polite"
            className="absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-black/60 px-3 py-1 text-sm text-white"
          >
            {index + 1} / {urls.length}
          </p>
        </>
      )}
    </div>
  );
}
