import { useEffect, useRef } from 'react';

// 화면 안 팝업. <dialog>가 Esc 닫기·포커스 가두기를 해 준다. 바깥(어두운 곳)을 눌러도 닫힌다
// scrollKey가 바뀌면(팝업 안에서 다른 화면으로 가면) 맨 위로 올린다
export default function Modal({ title, onClose, onBack, onClickCapture, scrollKey, children }) {
  const ref = useRef(null);
  useEffect(() => {
    // 개발 모드(StrictMode)는 effect를 두 번 부른다. 이미 열린 창에 showModal()하면 오류
    if (!ref.current.open) ref.current.showModal();
  }, []);
  useEffect(() => {
    ref.current.scrollTop = 0;
  }, [scrollKey]);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      // 안쪽 사진 창(<dialog>)이 닫힐 때의 close도 React가 여기로 올려 보내므로, 이 창이 닫힐 때만
      onClose={(e) => e.target === e.currentTarget && onClose?.()}
      onClick={(e) => e.target === e.currentTarget && ref.current.close()}
      onClickCapture={onClickCapture}
      className="m-auto max-h-[90vh] w-[min(64rem,95vw)] overflow-y-auto rounded-2xl p-0 backdrop:bg-black/60"
    >
      <div className="sticky top-0 z-20 flex items-center gap-2 border-b border-gray-200 bg-white px-2">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="min-h-11 shrink-0 rounded-lg px-3 text-sm hover:bg-gray-100"
          >
            ← 뒤로
          </button>
        )}
        <h2 className="min-w-0 flex-1 truncate px-2 font-semibold">{title}</h2>
        <button
          type="button"
          onClick={() => ref.current.close()}
          className="min-h-11 shrink-0 rounded-lg px-3 text-sm hover:bg-gray-100"
        >
          닫기
        </button>
      </div>
      {children}
    </dialog>
  );
}
