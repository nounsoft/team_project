import { MOCK, request } from './client.js';

// 가짜 응답은 VITE_USE_MOCK=true일 때만 불러온다(배포 화면에 섞이지 않게)
const mock = () => import('../mocks/auth.js');

export const signup = (body) =>
  MOCK ? mock().then((m) => m.signup(body)) : request('/api/auth/signup', { method: 'POST', body });

export const login = (body) =>
  MOCK ? mock().then((m) => m.login(body)) : request('/api/auth/login', { method: 'POST', body });

export const getMe = () =>
  MOCK ? mock().then((m) => m.getMe()) : request('/api/auth/me', { auth: true });
