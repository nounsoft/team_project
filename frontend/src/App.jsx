import { Routes, Route, Link } from 'react-router';
import Layout from './components/Layout.jsx';
import HomePage from './pages/HomePage.jsx';

// shortcut: 아직 안 만든 화면은 이름만 보여준다. 페이지 파일을 만들 때마다 하나씩 바꾼다
function Todo({ name }) {
  return <p className="py-16 text-center text-gray-500">{name} 화면 준비 중</p>;
}

function NotFound() {
  return (
    <div className="py-16 text-center">
      <p className="mb-4 text-lg">페이지를 찾을 수 없습니다</p>
      <Link to="/" className="text-primary underline">
        홈으로
      </Link>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/conditions" element={<Todo name="조건 선택" />} />
        <Route path="/results" element={<Todo name="추천 결과" />} />
        <Route path="/places/:id" element={<Todo name="여행지 상세" />} />
        <Route path="/places/:id/record" element={<Todo name="앨범 만들기" />} />
        <Route path="/records/new" element={<Todo name="앨범 만들기" />} />
        <Route path="/records/:recordId/edit" element={<Todo name="앨범 수정" />} />
        <Route path="/records/:id" element={<Todo name="앨범 보기" />} />
        <Route path="/login" element={<Todo name="로그인" />} />
        <Route path="/mypage" element={<Todo name="마이페이지" />} />
        <Route path="/stories" element={<Todo name="추천 글" />} />
        <Route path="/admin" element={<Todo name="관리자" />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
