import { createContext, createElement, useContext, useEffect, useMemo, useState } from 'react';
import { getMe, login as apiLogin, signup as apiSignup } from '../api/auth.js';
import { TOKEN_KEY } from '../api/client.js';

const AuthContext = createContext(null);

// 토큰을 읽고 쓰는 곳은 이 파일과 api/client.js 두 곳뿐이다
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem(TOKEN_KEY)));

  useEffect(() => {
    const onLogout = () => setUser(null);
    window.addEventListener('auth:logout', onLogout);
    if (localStorage.getItem(TOKEN_KEY)) {
      getMe()
        .then((data) => setUser(data.user))
        .catch(() => {}) // 401이면 client.js가 토큰을 지운다. 서버가 잠깐 멈춘 경우엔 토큰을 남긴다
        .finally(() => setLoading(false));
    }
    return () => window.removeEventListener('auth:logout', onLogout);
  }, []);

  const value = useMemo(() => {
    const start = (data) => {
      localStorage.setItem(TOKEN_KEY, data.token);
      setUser(data.user);
      return data.user;
    };
    return {
      user,
      isLoggedIn: Boolean(user),
      loading,
      login: (email, password) => apiLogin({ email, password }).then(start),
      signup: (body) => apiSignup(body).then(start),
      logout: () => {
        localStorage.removeItem(TOKEN_KEY);
        setUser(null);
      },
    };
  }, [user, loading]);

  return createElement(AuthContext, { value }, children);
}

export function useAuth() {
  return useContext(AuthContext);
}
