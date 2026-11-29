import { Link, NavLink, Outlet } from 'react-router';

const navClass = ({ isActive }) =>
  `flex min-h-11 items-center px-3 ${isActive ? 'text-primary font-semibold' : 'text-gray-700'}`;

// 로그인/마이페이지·관리자 메뉴는 useAuth를 만든 뒤 로그인 상태에 따라 바꾼다
export default function Layout() {
  return (
    <div className="flex min-h-screen flex-col font-sans text-gray-900">
      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4">
          <Link to="/" className="flex min-h-11 items-center text-lg font-bold text-primary">
            여행 가이드
          </Link>
          <nav className="flex text-sm">
            <NavLink to="/stories" className={navClass}>
              추천 글
            </NavLink>
            <NavLink to="/login" className={navClass}>
              로그인
            </NavLink>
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
