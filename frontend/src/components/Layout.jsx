import { Link, NavLink, Outlet } from 'react-router';
import { useAuth } from '../hooks/useAuth.js';

const navClass = ({ isActive }) =>
  `flex min-h-11 items-center px-2 md:px-3 ${isActive ? 'text-primary font-semibold' : 'text-gray-700'}`;

export default function Layout() {
  const { user, loading } = useAuth();
  return (
    <div className="flex min-h-screen flex-col overflow-x-clip font-sans text-gray-900">
      <header className="sticky top-0 z-10 border-b border-gray-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-4">
          <Link
            to="/"
            className="flex min-h-11 shrink-0 items-center text-lg font-bold text-primary"
          >
            여행 가이드
          </Link>
          <nav className="flex text-sm">
            <NavLink to="/stories" className={navClass}>
              추천 글
            </NavLink>
            {user?.role === 'admin' && (
              <NavLink to="/admin" className={navClass}>
                관리자
              </NavLink>
            )}
            {!loading && (
              <NavLink to={user ? '/mypage' : '/login'} className={navClass}>
                {user ? '마이페이지' : '로그인'}
              </NavLink>
            )}
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6">
        <Outlet />
      </main>
      <footer className="border-t border-gray-200 py-4 text-center text-xs text-gray-500">
        자료 출처: 한국관광공사
      </footer>
    </div>
  );
}
