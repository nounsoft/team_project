import { useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { useTitle } from '../hooks/useTitle.js';

// 우리 사이트 안 주소만 연다. 브라우저와 같은 방식으로 해석해 '//다른곳'·'/\다른곳'도 막고, 틀 안에 틀(/mobile)이 또 뜨지 않게
const safePath = (p) => {
  try {
    const u = new URL(p || '/', window.location.origin);
    if (u.origin !== window.location.origin || u.pathname.startsWith('/mobile')) return '/';
    return u.pathname + u.search + u.hash;
  } catch {
    return '/';
  }
};

// PC에서 폰 화면(390×844)으로 사이트를 눌러 보는 틀. 같은 사이트를 iframe으로 열어 로그인 상태도 그대로 쓴다
export default function MobilePreviewPage() {
  useTitle('모바일로 보기');
  const [params] = useSearchParams();
  const path = safePath(params.get('path'));
  const frame = useRef(null);
  const navigate = useNavigate();
  const goHome = () => {
    frame.current.src = '/';
  };
  // 틀 안에서 옮겨 다닌 마지막 화면을 PC로 연다(같은 사이트라 주소를 읽을 수 있음)
  const toPc = () => {
    let here = path;
    try {
      const loc = frame.current.contentWindow.location;
      here = loc.pathname + loc.search;
    } catch {
      // 틀이 바깥 사이트로 가 있으면 주소를 읽을 수 없으니 처음 연 화면으로
    }
    navigate(safePath(here));
  };

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex flex-wrap items-center justify-center gap-2">
        <h1 className="text-lg font-bold">모바일 화면으로 보기</h1>
        <span className="text-sm text-gray-600">390 × 844 (폰 크기)</span>
        <button
          type="button"
          onClick={goHome}
          className="min-h-11 rounded-lg border border-gray-300 px-4 text-sm hover:bg-gray-50"
        >
          처음 화면으로
        </button>
        <button
          type="button"
          onClick={toPc}
          className="min-h-11 rounded-lg bg-primary px-4 text-sm font-semibold text-white"
        >
          PC 화면으로
        </button>
      </div>
      <div className="rounded-[3rem] bg-gray-900 p-3 shadow-2xl">
        <iframe
          ref={frame}
          src={path}
          title="발자국 모바일 화면"
          className="block h-[844px] max-h-[80vh] w-[390px] max-w-[calc(100vw-4rem)] rounded-[2.25rem] bg-white"
        />
      </div>
    </div>
  );
}
