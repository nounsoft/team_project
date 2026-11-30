import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { errorMessage } from '../api/client.js';
import { addWish, removeWish } from '../api/wishes.js';
import { useAuth } from '../hooks/useAuth.js';

const HEART =
  'M12 21s-7.5-4.6-9.6-9.2C.9 8.6 2.8 5 6.3 5c2 0 3.3 1.1 3.9 2.2.3.5.6.8 1.8.8s1.5-.3 1.8-.8C14.4 6.1 15.7 5 17.7 5c3.5 0 5.4 3.6 3.9 6.8C19.5 16.4 12 21 12 21z';

// 찜(가고 싶어요). compact는 카드 사진 위의 동그란 하트, 아니면 글자 버튼
export default function WishButton({ placeId, wished, compact = false, onChange }) {
  const { isLoggedIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [on, setOn] = useState(Boolean(wished));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function toggle(event) {
    event.preventDefault();
    event.stopPropagation();
    if (!isLoggedIn) {
      navigate(`/login?redirect=${encodeURIComponent(location.pathname + location.search)}`);
      return;
    }
    if (busy) return;
    const next = !on;
    setOn(next); // 먼저 바꿔 보여 주고, 실패하면 되돌린다
    setBusy(true);
    setError('');
    try {
      await (next ? addWish(placeId) : removeWish(placeId));
      onChange?.(next);
    } catch (e) {
      setOn(!next);
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  const icon = (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true">
      <path
        d={HEART}
        className={on ? 'fill-accent stroke-accent' : 'fill-none stroke-current'}
        strokeWidth="2"
      />
    </svg>
  );

  if (compact) {
    return (
      <span className="flex flex-col items-end gap-1">
        <button
          type="button"
          onClick={toggle}
          aria-pressed={on}
          aria-label={on ? '찜 취소' : '가고 싶어요(찜)'}
          className="grid size-11 place-items-center rounded-full bg-white/90 text-gray-700 shadow-sm hover:bg-white"
        >
          {icon}
        </button>
        {error && (
          <span
            role="alert"
            className="max-w-40 rounded bg-white/95 px-1.5 py-0.5 text-xs text-red-600"
          >
            {error}
          </span>
        )}
      </span>
    );
  }
  return (
    <span className="inline-flex flex-col">
      <button
        type="button"
        onClick={toggle}
        aria-pressed={on}
        className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-gray-300 px-3 text-sm hover:bg-gray-50"
      >
        {icon}
        {on ? '찜했어요' : '가고 싶어요'}
      </button>
      {error && (
        <span role="alert" className="text-xs text-red-600">
          {error}
        </span>
      )}
    </span>
  );
}
