import { useState } from 'react';

// 추천 글 공유: 폰에서는 기기 공유 창(카카오톡 등), 없으면 링크를 복사한다
export default function ShareButton({ path, title }) {
  const [message, setMessage] = useState('');
  const url = `${window.location.origin}${path}`;

  async function share() {
    setMessage('');
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch (e) {
        if (e.name === 'AbortError') return; // 사용자가 공유 창을 닫음
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setMessage('링크를 복사했어요');
    } catch {
      setMessage(`이 주소를 복사해 주세요: ${url}`);
    }
  }

  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={share}
        className="inline-flex min-h-11 items-center rounded-lg border border-gray-300 bg-white px-3 text-sm hover:bg-gray-50"
      >
        공유하기
      </button>
      {message && (
        <span role="status" className="text-sm text-gray-600 break-all">
          {message}
        </span>
      )}
    </span>
  );
}
