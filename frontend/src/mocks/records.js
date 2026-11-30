import { EXPENSE_CATEGORIES, isCode } from '../constants/codes.js';
import {
  byNewest,
  currentUser,
  db,
  fail,
  isStory,
  newId,
  now,
  requireUser,
  toRecord,
  toReview,
  wait,
} from './store.js';

const PAGE_SIZE = 20;

function placeBrief(placeId) {
  const p = placeId && db.places.find((x) => x.id === placeId);
  return p ? { id: p.id, name: p.name, region: p.region, image: p.image } : null;
}

export async function getMyRecords() {
  await wait();
  const user = requireUser();
  const items = db.records
    .filter((r) => r.userId === user.id)
    .sort((a, b) => b.visitedAt.localeCompare(a.visitedAt))
    .map((r) => ({ ...toRecord(r), place: placeBrief(r.placeId) }));
  return { items };
}

export async function getStories({ region, page = 1 } = {}) {
  await wait();
  const all = db.records
    .filter((r) => isStory(r) && (!region || r.region === region))
    .sort(byNewest);
  const n = Number(page) || 1;
  const items = all.slice((n - 1) * PAGE_SIZE, n * PAGE_SIZE).map(toReview);
  return { items, page: n, hasMore: all.length > n * PAGE_SIZE };
}

export async function getRecord(id) {
  await wait();
  const record = db.records.find((r) => r.id === id);
  const user = currentUser();
  if (record && user?.id === record.userId) return { record: toRecord(record), isMine: true };
  if (record && (isStory(record) || (user?.role === 'admin' && record.isPublic))) {
    return { record: toReview(record), isMine: false };
  }
  fail(404, 'NOT_FOUND', '앨범을 찾을 수 없습니다');
}

// 서버 검증(docs/api.md POST /api/records)의 핵심만 흉내 낸다
function applyBody(record, body) {
  const next = { ...record };
  for (const key of ['title', 'visitedAt', 'rating', 'text', 'images', 'restaurants', 'stays']) {
    if (key in body) next[key] = body[key];
  }
  if ('isPublic' in body) next.isPublic = body.isPublic;
  if ('expenses' in body) {
    const ok =
      Array.isArray(body.expenses) &&
      body.expenses.length <= 20 &&
      body.expenses.every(
        (e) =>
          isCode(EXPENSE_CATEGORIES, e?.category) &&
          Number.isInteger(e.amount) &&
          e.amount >= 0 &&
          e.amount <= 10_000_000,
      );
    if (!ok) fail(400, 'VALIDATION_ERROR', '경비 항목을 확인해 주세요');
    next.expenses = body.expenses.map(({ category, amount }) => ({ category, amount }));
  }
  if ('placeId' in body) {
    if (body.placeId) {
      const place = db.places.find((p) => p.id === body.placeId && !p.isHidden);
      if (!place) fail(404, 'NOT_FOUND', '여행지를 찾을 수 없습니다');
      Object.assign(next, { placeId: place.id, placeName: place.name, region: place.region });
    } else {
      Object.assign(next, { placeId: null, placeName: body.placeName, region: body.region });
    }
  }
  if (!next.placeId && (!next.placeName || next.placeName.length < 2 || !next.region)) {
    fail(400, 'VALIDATION_ERROR', '여행지 이름(2~50자)과 지역을 입력해 주세요');
  }
  if (!next.visitedAt || !Number.isInteger(next.rating) || next.rating < 1 || next.rating > 5) {
    fail(400, 'VALIDATION_ERROR', '방문일과 별점을 확인해 주세요');
  }
  if (next.images.length > 20) fail(400, 'VALIDATION_ERROR', '사진은 20장까지 올릴 수 있습니다');
  return { ...next, updatedAt: now() };
}

export async function createRecord(body) {
  await wait();
  const user = requireUser();
  const base = {
    id: newId('r'),
    userId: user.id,
    placeId: null,
    placeName: '',
    region: '',
    title: '',
    text: '',
    images: [],
    restaurants: [],
    stays: [],
    isPublic: false,
    isHiddenByAdmin: false,
    expenses: [],
    createdAt: now(),
  };
  const record = applyBody(base, { placeId: null, ...body });
  db.records.push(record);
  if (record.placeId) user.wishPlaceIds = user.wishPlaceIds.filter((id) => id !== record.placeId);
  return { record: toRecord(record) };
}

function findMine(id, options) {
  const user = requireUser(options);
  const index = db.records.findIndex((r) => r.id === id);
  if (index < 0) fail(404, 'NOT_FOUND', '앨범을 찾을 수 없습니다');
  if (db.records[index].userId !== user.id) fail(403, 'FORBIDDEN', '내 앨범만 고칠 수 있습니다');
  return index;
}

export async function updateRecord(id, body) {
  await wait();
  const index = findMine(id);
  db.records[index] = applyBody(db.records[index], body);
  const { placeId, userId } = db.records[index];
  const owner = db.users.find((u) => u.id === userId);
  if (body.placeId && owner) owner.wishPlaceIds = owner.wishPlaceIds.filter((x) => x !== placeId);
  return { record: toRecord(db.records[index]) };
}

export async function deleteRecord(id) {
  await wait();
  const index = findMine(id, { allowBlocked: true });
  db.records.splice(index, 1);
  return { id };
}

export async function getUploadSignature() {
  await wait(100);
  requireUser();
  return {
    cloudName: 'mock',
    apiKey: '0',
    timestamp: Math.floor(Date.now() / 1000),
    signature: 'mock',
    folder: 'travel-guide/records',
    allowedFormats: 'jpg,png,webp',
  };
}

// 가짜 모드에서는 Cloudinary 대신 브라우저 안의 임시 주소를 쓴다
export async function uploadImage(blob) {
  await wait(300);
  return { url: URL.createObjectURL(blob), publicId: `travel-guide/records/${newId('mock')}` };
}
