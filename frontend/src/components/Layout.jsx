import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { useAuth } from '../hooks/useAuth.js';
import Logo from './Logo.jsx';

const navClass = ({ isActive }) =>
  `flex min-h-11 items-center px-2 whitespace-nowrap md:px-3 ${isActive ? 'text-primary font-semibold' : 'text-gray-700'}`;

export default function Layout() {
  const { user, loading, logout } = useAuth();
  const { pathname, search } = useLocation();
  // 마이페이지는 왼쪽(지도)·오른쪽(앨범) 두 칸이라 넓게 쓴다
  const width = pathname === '/mypage' ? 'max-w-7xl' : 'max-w-5xl';
  return (
    <div className="flex min-h-screen flex-col overflow-x-clip font-sans text-gray-900">
      <header className="sticky top-0 z-10 border-b border-gray-200 bg-white/95 backdrop-blur">
        <div
          className={`mx-auto flex ${width} flex-wrap items-center justify-between gap-x-2 px-4`}
        >
          <Link to="/" className="flex min-h-11 shrink-0 items-center" aria-label="발자국 홈">
            <Logo />
          </Link>
          {/* 관리자(메뉴 5개)는 폰에서 한 줄에 안 들어가 글자가 꺾이지 않게 메뉴 줄을 통째로 아래로 내린다 */}
          <nav className="ml-auto flex flex-wrap justify-end text-sm md:text-base">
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
            {!loading && user && (
              <NavLink to="/records/new" className={navClass}>
                앨범 만들기
              </NavLink>
            )}
            {!loading && user && (
              <button
                type="button"
                onClick={logout}
                className="min-h-11 px-2 whitespace-nowrap text-gray-700 md:px-3"
              >
                로그아웃
              </button>
            )}
            {/* PC에서 지금 화면을 폰 크기로 바로 보는 버튼이라 폰(md 미만)에서는 숨긴다 */}
            {pathname !== '/mobile' && (
              <Link
                to={`/mobile?path=${encodeURIComponent(pathname + search)}`}
                className="ml-2 hidden min-h-11 items-center gap-1.5 self-center rounded-full border border-primary px-4 text-sm font-semibold whitespace-nowrap text-primary hover:bg-primary/5 md:flex"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="size-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <rect x="6" y="2" width="12" height="20" rx="2.5" />
                  <path d="M11 18h2" />
                </svg>
                모바일로 보기
              </Link>
            )}
          </nav>
        </div>
      </header>
      <main className={`mx-auto w-full ${width} flex-1 px-4 py-6`}>
        <Outlet />
      </main>
      <footer className="border-t border-gray-200 py-4 text-center text-xs text-gray-500">
        자료 출처: 한국관광공사
      </footer>
    </div>
  );
}
