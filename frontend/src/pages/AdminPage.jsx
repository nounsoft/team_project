import { useState } from 'react';
import { Navigate } from 'react-router';
import BadgesTab from '../components/admin/BadgesTab.jsx';
import LinksTab from '../components/admin/LinksTab.jsx';
import RecordsTab from '../components/admin/RecordsTab.jsx';
import UsersTab from '../components/admin/UsersTab.jsx';
import VenuesTab from '../components/admin/VenuesTab.jsx';
import Loading from '../components/Loading.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { useTitle } from '../hooks/useTitle.js';

const TABS = {
  venues: ['여행지·맛집·숙소', VenuesTab],
  links: ['블로그 글 연결', LinksTab],
  records: ['추천 글', RecordsTab],
  users: ['회원', UsersTab],
  badges: ['발자국 배지', BadgesTab],
};

// 화면은 관리자에게만 보이지만, 실제 권한 검사는 서버가 한다
export default function AdminPage() {
  const { user, loading } = useAuth();
  useTitle('관리자');
  const [tab, setTab] = useState('venues');
  if (loading) return <Loading />;
  if (user?.role !== 'admin') return <Navigate to="/" replace />;

  const Tab = TABS[tab][1];
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">관리자</h1>
      <div role="tablist" className="flex overflow-x-auto border-b border-gray-200">
        {Object.entries(TABS).map(([key, [label]]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
            className={`min-h-11 shrink-0 border-b-2 px-4 text-sm ${tab === key ? 'border-primary font-semibold text-primary' : 'border-transparent text-gray-600'}`}
          >
            {label}
          </button>
        ))}
      </div>
      <Tab />
    </div>
  );
}
