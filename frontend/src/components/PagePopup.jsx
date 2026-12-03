import { useState } from 'react';
import PlaceDetailPage from '../pages/PlaceDetailPage.jsx';
import RecordDetailPage from '../pages/RecordDetailPage.jsx';
import RecordFormPage from '../pages/RecordFormPage.jsx';
import Modal from './Modal.jsx';

// 팝업 안에서 보여 줄 수 있는 화면. 여기 없는 주소(로그인 등)는 원래대로 페이지 이동
const PAGES = [
  [/^\/records\/([^/]+)\/edit$/, '앨범 수정'],
  [/^\/records\/new$/, '여행 앨범 만들기'],
  [/^\/records\/([^/]+)$/, '앨범 보기'],
  [/^\/places\/([^/]+)\/record$/, '여행 앨범 만들기'],
  [/^\/places\/([^/]+)$/, '여행지 정보'],
];
const match = (path) => {
  for (const [re, title] of PAGES) {
    const m = re.exec(path);
    if (m) return { re, title, id: m[1] };
  }
  return null;
};

// 마이페이지의 팝업 창. 안쪽 링크(수정·일기 채우기·여행지 보기·추천 글·근처 여행지)를 가로채
// 팝업 안에서 화면을 바꾸고, "뒤로"로 앞 화면에 돌아간다. start: 처음 열 주소
export default function PagePopup({ start, onClose, onChanged, onDeleted = onClose }) {
  const [stack, setStack] = useState([start]);
  const path = stack.at(-1);
  const page = match(path);
  const push = (next) => setStack((s) => [...s, next]);
  const back = () => setStack((s) => s.slice(0, -1));

  function catchLink(e) {
    const a = e.target.closest('a[href]');
    if (!a || a.target || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) {
      return;
    }
    const url = new URL(a.href);
    if (url.origin !== window.location.origin || !match(url.pathname)) return;
    // react-router의 Link는 이미 막힌 클릭이면 페이지를 옮기지 않는다
    e.preventDefault();
    // 쿼리(?age= 등)는 버린다. 팝업 화면은 주소의 id만 쓴다
    push(url.pathname);
  }

  // 저장하면 그 앨범 보기로(수정이었으면 앞 화면인 앨범 보기로 돌아가 새로 불러옴)
  function saved(record) {
    onChanged();
    setStack((s) =>
      page.re === PAGES[0][0] && s.length > 1
        ? s.slice(0, -1)
        : [...s.slice(0, -1), `/records/${record.id}`],
    );
  }

  let content;
  if (page.title === '앨범 보기') {
    content = <RecordDetailPage recordId={page.id} onDeleted={onDeleted} />;
  } else if (page.title === '여행지 정보') {
    content = (
      <div className="p-4 md:p-6">
        <PlaceDetailPage placeId={page.id} />
      </div>
    );
  } else {
    content = (
      <div className="p-4 md:p-6">
        <RecordFormPage
          recordId={page.re === PAGES[0][0] ? page.id : undefined}
          placeId={page.re === PAGES[3][0] ? page.id : undefined}
          onSaved={saved}
        />
      </div>
    );
  }

  return (
    <Modal
      title={page.title}
      onClose={onClose}
      onBack={stack.length > 1 ? back : undefined}
      onClickCapture={catchLink}
      scrollKey={`${stack.length}-${path}`}
    >
      {/* 같은 화면으로 돌아와도 새로 불러오도록 쌓인 위치까지 key에 넣는다 */}
      <div key={`${stack.length}-${path}`}>{content}</div>
    </Modal>
  );
}
