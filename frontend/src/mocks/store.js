// 가짜 서버의 메모리 저장소. data.json = travel_dev 기본 여행지 34곳(11/29 내보냄).
// shortcut: 새로고침하면 가입·앨범 변경이 사라진다. 실제 서버(VITE_USE_MOCK=false)로 바꾸면 필요 없음
import data from './data.json';
import { ApiError, TOKEN_KEY } from '../api/client.js';

const withAdmin = (doc, source = 'tourapi') => ({ ...doc, isHidden: false, source });

export const db = {
  places: data.places.map((p) => withAdmin(p)),
  restaurants: data.restaurants.map((r) => withAdmin(r)),
  stays: data.stays.map((s) => withAdmin(s)),
  users: [
    { id: 'u1', email: 'demo@example.com', nickname: '여행자', ageGroup: '20s', role: 'user' },
    { id: 'u2', email: 'admin@example.com', nickname: '관리자', ageGroup: '30s', role: 'admin' },
    { id: 'u3', email: 'sea@example.com', nickname: '바다사랑', ageGroup: '40s', role: 'user' },
  ].map((u) => ({
    ...u,
    password: 'password1234',
    isBlocked: false,
    wishPlaceIds: [],
    createdAt: now(),
  })),
  records: [],
  blogLinks: [],
  nextId: 1,
};

export function now() {
  return new Date().toISOString();
}

export function newId(prefix) {
  db.nextId += 1;
  return `${prefix}${Date.now().toString(16)}${db.nextId}`;
}

export const wait = (ms = 250) => new Promise((resolve) => setTimeout(resolve, ms));

export function fail(status, code, message) {
  throw new ApiError(status, code, message);
}

export function currentUser() {
  const token = localStorage.getItem(TOKEN_KEY);
  const user = token && db.users.find((u) => `mock-${u.id}` === token);
  return user && !user.isBlocked ? user : null;
}

export function requireUser({ allowBlocked = false } = {}) {
  const token = localStorage.getItem(TOKEN_KEY);
  const user = token && db.users.find((u) => `mock-${u.id}` === token);
  if (!user) fail(401, 'UNAUTHORIZED', '로그인이 필요합니다');
  if (user.isBlocked && !allowBlocked) fail(403, 'FORBIDDEN', '이용이 제한된 계정입니다');
  return user;
}

export function requireAdmin() {
  const user = requireUser();
  if (user.role !== 'admin') fail(403, 'FORBIDDEN', '관리자만 할 수 있습니다');
  return user;
}

export const publicUser = ({ id, email, nickname, ageGroup, role }) => ({
  id,
  email,
  nickname,
  ageGroup,
  role,
});

export function distanceKm(a, b) {
  const rad = (d) => (d * Math.PI) / 180;
  const h =
    Math.sin(rad(b.lat - a.lat) / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return Math.round(2 * 6371 * Math.asin(Math.sqrt(h)) * 10) / 10;
}

export function visitedIds(user) {
  if (!user) return new Set();
  return new Set(db.records.filter((r) => r.userId === user.id && r.placeId).map((r) => r.placeId));
}

export const wishedIds = (user) => new Set(user?.wishPlaceIds ?? []);

export function toSummary(place, { score = 0, visited = false, wished = false } = {}) {
  const { id, name, summary, region, image, ages, purposes, companions } = place;
  return { id, name, summary, region, image, ages, purposes, companions, score, visited, wished };
}

const userOf = (record) => db.users.find((u) => u.id === record.userId);

// 추천 글 = 공개 + 관리자가 안 숨김 + 숨긴 여행지에 안 붙음 + 차단 회원 것 아님
export function isStory(record) {
  if (!record.isPublic || record.isHiddenByAdmin || userOf(record)?.isBlocked) return false;
  if (!record.placeId) return true;
  return !db.places.find((p) => p.id === record.placeId)?.isHidden;
}

export function toReview(record) {
  const { id, title, placeId, placeName, region, rating, text, images, restaurants, stays } =
    record;
  return {
    id,
    nickname: userOf(record)?.nickname ?? '알 수 없음',
    title,
    placeId,
    placeName,
    region,
    rating,
    text,
    images,
    restaurants,
    stays,
    visitedAt: record.visitedAt,
    createdAt: record.createdAt,
  };
}

export function toRecord(record) {
  const { userId: _userId, ...rest } = record;
  return rest;
}

export const byNewest = (a, b) => b.createdAt.localeCompare(a.createdAt);

// 시연용 추천 글 몇 개
function seed(userId, placeIndex, fields) {
  const place = db.places[placeIndex];
  db.records.push({
    id: newId('r'),
    userId,
    placeId: place?.id ?? null,
    placeName: place?.name ?? fields.placeName,
    region: place?.region ?? fields.region,
    title: '',
    visitedAt: '2026-11-01',
    rating: 5,
    text: '',
    images: [],
    restaurants: [],
    stays: [],
    isPublic: true,
    isHiddenByAdmin: false,
    expenses: [],
    createdAt: now(),
    updatedAt: now(),
    ...fields,
  });
}
seed('u3', 0, {
  title: '성곽길 따라 한 바퀴',
  text: '성곽을 따라 걷다 보면 시내가 한눈에 보여요. 해 질 무렵이 가장 예뻤습니다.',
  restaurants: [{ name: '근처 통닭 골목', url: null }],
  visitedAt: '2026-10-12',
});
seed('u3', 1, { title: '', rating: 4, text: '아이들과 가기 좋았어요.', visitedAt: '2026-09-03' });
seed('u3', null, {
  placeName: '우리 동네 작은 바닷가',
  region: 'gangwon',
  title: '목록에 없는 숨은 바다',
  text: '사람이 적어서 조용히 쉬다 왔습니다.',
  stays: [{ name: '바닷가 펜션', url: 'https://blog.naver.com/' }],
  visitedAt: '2026-08-20',
});
seed('u1', 2, { isPublic: false, rating: 3, text: '나만 보는 메모', visitedAt: '2026-07-07' });
