// 시연 계정: demo@example.com / admin@example.com, 비밀번호 password1234
import { db, fail, newId, now, publicUser, requireUser, wait } from './store.js';

const session = (user) => ({ token: `mock-${user.id}`, user: publicUser(user) });

export async function signup({ email, password, nickname, ageGroup, agreed }) {
  await wait();
  const normalized = String(email ?? '')
    .trim()
    .toLowerCase();
  if (!normalized.includes('@') || String(password ?? '').length < 8 || !nickname || !ageGroup) {
    fail(400, 'VALIDATION_ERROR', '입력값을 확인해 주세요');
  }
  if (agreed !== true) fail(400, 'VALIDATION_ERROR', '개인정보 수집에 동의해 주세요');
  if (db.users.some((u) => u.email === normalized)) {
    fail(409, 'EMAIL_TAKEN', '이미 가입된 이메일입니다');
  }
  const user = {
    id: newId('u'),
    email: normalized,
    password,
    nickname,
    ageGroup,
    role: 'user',
    isBlocked: false,
    wishPlaceIds: [],
    createdAt: now(),
  };
  db.users.push(user);
  return session(user);
}

export async function login({ email, password }) {
  await wait();
  const user = db.users.find((u) => u.email === String(email ?? '').toLowerCase());
  if (!user || user.password !== password) {
    fail(401, 'INVALID_CREDENTIALS', '이메일 또는 비밀번호가 올바르지 않습니다');
  }
  if (user.isBlocked) fail(403, 'FORBIDDEN', '이용이 제한된 계정입니다');
  return session(user);
}

export async function getMe() {
  await wait(100);
  return { user: publicUser(requireUser()) };
}
