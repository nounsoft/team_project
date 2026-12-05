import { Link, Route, Routes } from 'react-router';
import Layout from './components/Layout.jsx';
import { useTitle } from './hooks/useTitle.js';
import RequireAuth from './components/RequireAuth.jsx';
import AdminPage from './pages/AdminPage.jsx';
import ConditionPage from './pages/ConditionPage.jsx';
import HomePage from './pages/HomePage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import MobilePreviewPage from './pages/MobilePreviewPage.jsx';
import MyPage from './pages/MyPage.jsx';
import PlaceDetailPage from './pages/PlaceDetailPage.jsx';
import RecordDetailPage from './pages/RecordDetailPage.jsx';
import RecordFormPage from './pages/RecordFormPage.jsx';
import ResultPage from './pages/ResultPage.jsx';
import StoryListPage from './pages/StoryListPage.jsx';

function NotFound() {
  useTitle('페이지를 찾을 수 없음');
  return (
    <div className="py-16 text-center">
      <p className="mb-4 text-lg">페이지를 찾을 수 없습니다</p>
      <Link to="/" className="text-primary underline">
        홈으로
      </Link>
    </div>
  );
}

const auth = (page) => <RequireAuth>{page}</RequireAuth>;

// 주소·쿼리 이름은 frontend/AGENTS.md 4절 그대로
export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/conditions" element={<ConditionPage />} />
        <Route path="/results" element={<ResultPage />} />
        <Route path="/places/:id" element={<PlaceDetailPage />} />
        <Route path="/places/:id/record" element={auth(<RecordFormPage />)} />
        <Route path="/records/new" element={auth(<RecordFormPage />)} />
        <Route path="/records/:recordId/edit" element={auth(<RecordFormPage />)} />
        <Route path="/records/:id" element={<RecordDetailPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/mypage" element={auth(<MyPage />)} />
        <Route path="/stories" element={<StoryListPage />} />
        <Route path="/admin" element={<AdminPage />} />
        <Route path="/mobile" element={<MobilePreviewPage />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
