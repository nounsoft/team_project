// 관리자 API(docs/api.md 4절) 가짜 응답. 각 함수는 api/admin.js의 options({ body, query, ...id })를 받는다
import {
  byNewest,
  db,
  fail,
  newId,
  now,
  publicUser,
  requireAdmin,
  toReview,
  wait,
} from './store.js';

const byName = (a, b) => a.name.localeCompare(b.name, 'ko');

async function admin() {
  await wait();
  return requireAdmin();
}

function manualId(list, region) {
  const prefix = `manual-${region}-`;
  const max = Math.max(
    0,
    ...list.filter((x) => x.id.startsWith(prefix)).map((x) => Number(x.id.slice(prefix.length))),
  );
  if (max >= 99) fail(400, 'VALIDATION_ERROR', '이 지역의 직접 입력 번호가 다 찼습니다');
  return `${prefix}${String(max + 1).padStart(2, '0')}`;
}

function update(list, id, body, locked) {
  const item = list.find((x) => x.id === id);
  if (!item) fail(404, 'NOT_FOUND', '찾을 수 없습니다');
  for (const [key, value] of Object.entries(body)) if (!locked.includes(key)) item[key] = value;
  item.updatedAt = now();
  return item;
}

// --- 여행지 ---
export async function getAdminPlaces() {
  await admin();
  return { items: [...db.places].sort(byName) };
}

export async function createAdminPlace({ body }) {
  await admin();
  if (!body.region || !body.name) fail(400, 'VALIDATION_ERROR', '지역과 이름은 꼭 넣어 주세요');
  const place = {
    images: [],
    restaurantIds: [],
    stayIds: [],
    hours: null,
    tel: null,
    fee: null,
    image: null,
    priceDate: null,
    ...body,
    id: manualId(db.places, body.region),
    isHidden: false,
    source: 'manual',
  };
  db.places.push(place);
  return { place };
}

export async function updateAdminPlace({ placeId, body }) {
  await admin();
  return { place: update(db.places, placeId, body, ['id', 'source', 'region']) };
}

// --- 맛집·숙소 ---
function createVenue(list, body) {
  const { region, placeId, ...fields } = body;
  if (!region || !fields.name) fail(400, 'VALIDATION_ERROR', '지역과 이름은 꼭 넣어 주세요');
  const place = placeId && db.places.find((p) => p.id === placeId && !p.isHidden);
  if (placeId && !place) fail(404, 'NOT_FOUND', '여행지를 찾을 수 없습니다');
  const item = {
    image: null,
    images: [],
    tel: null,
    priceMin: null,
    priceMax: null,
    ...fields,
    id: manualId(list, region),
    isHidden: false,
    source: 'manual',
  };
  list.push(item);
  if (place) place[list === db.stays ? 'stayIds' : 'restaurantIds'].push(item.id);
  return item;
}

export async function getAdminRestaurants() {
  await admin();
  return { items: [...db.restaurants].sort(byName) };
}
export async function createAdminRestaurant({ body }) {
  await admin();
  return { restaurant: createVenue(db.restaurants, body) };
}
export async function updateAdminRestaurant({ restaurantId, body }) {
  await admin();
  return { restaurant: update(db.restaurants, restaurantId, body, ['id', 'source']) };
}

export async function getAdminStays() {
  await admin();
  return { items: [...db.stays].sort(byName) };
}
export async function createAdminStay({ body }) {
  await admin();
  return { stay: createVenue(db.stays, body) };
}
export async function updateAdminStay({ stayId, body }) {
  await admin();
  return { stay: update(db.stays, stayId, body, ['id', 'source']) };
}

// --- 블로그 글 연결 ---
export async function getAdminBlogLinks({ query }) {
  await admin();
  const items = db.blogLinks
    .filter((l) => l.targetType === query.targetType && l.targetId === query.targetId)
    .sort(byNewest);
  return { items };
}

export async function createAdminBlogLink({ body }) {
  await admin();
  const list = body.targetType === 'stay' ? db.stays : db.restaurants;
  if (!list.some((x) => x.id === body.targetId)) fail(404, 'NOT_FOUND', '대상을 찾을 수 없습니다');
  if (!String(body.url ?? '').startsWith('https://') || !body.title) {
    fail(400, 'VALIDATION_ERROR', '주소(https://)와 제목을 넣어 주세요');
  }
  const dup = db.blogLinks.some(
    (l) => l.targetType === body.targetType && l.targetId === body.targetId && l.url === body.url,
  );
  if (dup) fail(409, 'DUPLICATE', '이미 연결된 글입니다');
  const blogLink = { ...body, id: newId('b'), createdAt: now() };
  db.blogLinks.push(blogLink);
  return { blogLink };
}

export async function deleteAdminBlogLink({ linkId }) {
  await admin();
  db.blogLinks = db.blogLinks.filter((l) => l.id !== linkId);
  return { id: linkId };
}

// --- 추천 글 ---
const toAdminRecord = (r) => {
  const user = db.users.find((u) => u.id === r.userId);
  return {
    ...toReview(r),
    isHiddenByAdmin: r.isHiddenByAdmin,
    user: { id: user.id, nickname: user.nickname, isBlocked: user.isBlocked },
  };
};

export async function getAdminRecords({ query = {} } = {}) {
  await admin();
  const page = Number(query.page) || 1;
  const all = db.records
    .filter((r) => r.isPublic && (query.hidden !== 'true' || r.isHiddenByAdmin))
    .sort(byNewest);
  return {
    items: all.slice((page - 1) * 20, page * 20).map(toAdminRecord),
    page,
    hasMore: all.length > page * 20,
  };
}

export async function updateAdminRecord({ recordId, body }) {
  await admin();
  const record = db.records.find((r) => r.id === recordId && r.isPublic);
  if (!record) fail(404, 'NOT_FOUND', '추천 글을 찾을 수 없습니다');
  if ('isHiddenByAdmin' in body) record.isHiddenByAdmin = body.isHiddenByAdmin;
  if (body.placeId) {
    if (record.placeId) fail(400, 'VALIDATION_ERROR', '이미 여행지에 연결된 앨범입니다');
    const place = db.places.find((p) => p.id === body.placeId && !p.isHidden);
    if (!place) fail(404, 'NOT_FOUND', '여행지를 찾을 수 없습니다');
    Object.assign(record, { placeId: place.id, placeName: place.name, region: place.region });
  }
  return { record: toAdminRecord(record) };
}

// --- 회원 ---
const toAdminUser = (u) => ({ ...publicUser(u), isBlocked: u.isBlocked, createdAt: u.createdAt });

export async function getAdminUsers() {
  await admin();
  return { items: db.users.map(toAdminUser) };
}

export async function updateAdminUser({ userId, body }) {
  const me = await admin();
  if (userId === me.id) fail(400, 'VALIDATION_ERROR', '자기 계정은 막을 수 없습니다');
  const user = db.users.find((u) => u.id === userId);
  if (!user) fail(404, 'NOT_FOUND', '회원을 찾을 수 없습니다');
  user.isBlocked = Boolean(body.isBlocked);
  return { user: toAdminUser(user) };
}
