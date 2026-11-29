import { useState } from 'react';

// 긴 글은 몇 줄만 보여 주고 "더 보기"로 펼친다(폰에서 아래 내용까지 너무 멀지 않게)
export default function MoreText({ text, limit = 200 }) {
  const [open, setOpen] = useState(false);
  const long = text.length > limit;
  return (
    <div>
      <p
        className={`leading-relaxed whitespace-pre-line text-gray-800 ${long && !open ? 'line-clamp-5' : ''}`}
      >
        {text}
      </p>
      {long && (
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className="min-h-11 text-sm text-primary"
        >
          {open ? '접기' : '더 보기'}
        </button>
      )}
    </div>
  );
}
