import { Router } from 'express';
import mongoose from 'mongoose';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { validateBlogLink } from '../middleware/validate.js';
import {
  AGE_GROUPS,
  COMPANIONS,
  isCode,
  PURPOSES,
  REGIONS,
  STAY_TYPES,
} from '../constants/codes.js';
import { BlogLink } from '../models/BlogLink.js';
import { Place } from '../models/Place.js';
import { Record } from '../models/Record.js';
import { Restaurant } from '../models/Restaurant.js';
import { Stay } from '../models/Stay.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/errors.js';
import { trusted } from '../utils/filter.js';
import {
  toAdminBlogLink,
  toAdminPlace,
  toAdminRecord,
  toAdminRestaurant,
  toAdminStay,
  toAdminUser,
} from '../utils/serialize.js';

const router = Router();
router.use(requireAuth(), requireAdmin);

function assertString(v, label) {
  if (typeof v !== 'string') {
    throw new ApiError(400, 'VALIDATION_ERROR', `${label}은(는) 문자열이어야 합니다`);
  }
}

/** manual-<region>-NN 다음 번호 */
async function nextManualId(Model, region) {
  if (!isCode(REGIONS, region)) {
    throw new ApiError(400, 'VALIDATION_ERROR', '지역을 확인해 주세요');
  }
  const prefix = `manual-${region}-`;
  const docs = await Model.find({ _id: trusted({ $regex: `^${prefix}` }) }).select('_id');
  let max = 0;
  for (const d of docs) {
    const n = Number(String(d._id).slice(prefix.length));
    if (Number.isFinite(n) && n > max) max = n;
  }
  if (max >= 99) {
    throw new ApiError(400, 'VALIDATION_ERROR', '직접 입력 번호가 99를 넘을 수 없습니다');
  }
  const next = String(max + 1).padStart(2, '0');
  return `${prefix}${next}`;
}

function requireTags(body) {
  for (const [key, map] of [
    ['ages', AGE_GROUPS],
    ['purposes', PURPOSES],
    ['companions', COMPANIONS],
  ]) {
    if (
      !Array.isArray(body[key]) ||
      body[key].length < 1 ||
      !body[key].every((c) => isCode(map, c))
    ) {
      throw new ApiError(400, 'VALIDATION_ERROR', `${key}를 확인해 주세요`);
    }
  }
}

// —— places ——
router.get('/places', async (_req, res) => {
  const items = await Place.find().sort({ name: 1 });
  res.json({ data: { items: items.map(toAdminPlace) } });
});

router.post('/places', async (req, res) => {
  const b = req.body ?? {};
  assertString(b.region ?? '', '지역');
  assertString(b.name ?? '', '이름');
  assertString(b.summary ?? '', '한 줄 소개');
  assertString(b.description ?? '', '소개');
  assertString(b.address ?? '', '주소');
  if (typeof b.lat !== 'number' || typeof b.lng !== 'number') {
    throw new ApiError(400, 'VALIDATION_ERROR', '좌표를 확인해 주세요');
  }
  if (typeof b.summary === 'string' && b.summary.length > 60) {
    throw new ApiError(400, 'VALIDATION_ERROR', '한 줄 소개는 60자 이내여야 합니다');
  }
  requireTags(b);
  const _id = await nextManualId(Place, b.region);
  const place = await Place.create({
    _id,
    region: b.region,
    name: b.name,
    summary: b.summary,
    description: b.description,
    address: b.address,
    lat: b.lat,
    lng: b.lng,
    ages: b.ages,
    purposes: b.purposes,
    companions: b.companions,
    hours: b.hours ?? null,
    tel: b.tel ?? null,
    fee: b.fee ?? null,
    image: b.image ?? null,
    images: b.images ?? [],
    restaurantIds: b.restaurantIds ?? [],
    stayIds: b.stayIds ?? [],
    priceDate: b.priceDate ?? null,
    isHidden: false,
    source: 'manual',
  });
  res.status(201).json({ data: { place: toAdminPlace(place) } });
});

router.put('/places/:id', async (req, res) => {
  const place = await Place.findById(req.params.id);
  if (!place) throw new ApiError(404, 'NOT_FOUND', '여행지를 찾을 수 없습니다');
  const b = req.body ?? {};
  const allowed = [
    'name',
    'summary',
    'description',
    'address',
    'lat',
    'lng',
    'ages',
    'purposes',
    'companions',
    'hours',
    'tel',
    'fee',
    'image',
    'images',
    'restaurantIds',
    'stayIds',
    'priceDate',
    'isHidden',
  ];
  for (const key of allowed) {
    if (key in b) place[key] = b[key];
  }
  await place.save();
  res.json({ data: { place: toAdminPlace(place) } });
});

// —— restaurants / stays ——
async function listSide(Model, toAdmin) {
  const items = await Model.find().sort({ name: 1 });
  return items.map(toAdmin);
}

router.get('/restaurants', async (_req, res) => {
  res.json({ data: { items: await listSide(Restaurant, toAdminRestaurant) } });
});

router.get('/stays', async (_req, res) => {
  res.json({ data: { items: await listSide(Stay, toAdminStay) } });
});

router.post('/restaurants', async (req, res) => {
  const b = req.body ?? {};
  assertString(b.region ?? '', '지역');
  assertString(b.name ?? '', '이름');
  assertString(b.address ?? '', '주소');
  if (typeof b.lat !== 'number' || typeof b.lng !== 'number') {
    throw new ApiError(400, 'VALIDATION_ERROR', '좌표를 확인해 주세요');
  }
  if (b.priceMin != null && b.priceMax != null && b.priceMin > b.priceMax) {
    throw new ApiError(400, 'VALIDATION_ERROR', '가격 범위를 확인해 주세요');
  }
  const _id = await nextManualId(Restaurant, b.region);
  const restaurant = await Restaurant.create({
    _id,
    name: b.name,
    address: b.address,
    lat: b.lat,
    lng: b.lng,
    menu: b.menu ?? null,
    priceMin: b.priceMin ?? null,
    priceMax: b.priceMax ?? null,
    tel: b.tel ?? null,
    image: b.image ?? null,
    images: b.images ?? [],
    isHidden: false,
    source: 'manual',
  });
  if (b.placeId) {
    const place = await Place.findOne({ _id: b.placeId, isHidden: false });
    if (!place) throw new ApiError(404, 'NOT_FOUND', '여행지를 찾을 수 없습니다');
    place.restaurantIds.push(_id);
    await place.save();
  }
  res.status(201).json({ data: { restaurant: toAdminRestaurant(restaurant) } });
});

router.post('/stays', async (req, res) => {
  const b = req.body ?? {};
  assertString(b.region ?? '', '지역');
  assertString(b.name ?? '', '이름');
  assertString(b.address ?? '', '주소');
  assertString(b.type ?? '', '숙소 유형');
  if (!isCode(STAY_TYPES, b.type)) {
    throw new ApiError(400, 'VALIDATION_ERROR', '숙소 유형을 확인해 주세요');
  }
  if (typeof b.lat !== 'number' || typeof b.lng !== 'number') {
    throw new ApiError(400, 'VALIDATION_ERROR', '좌표를 확인해 주세요');
  }
  const _id = await nextManualId(Stay, b.region);
  const stay = await Stay.create({
    _id,
    name: b.name,
    type: b.type,
    address: b.address,
    lat: b.lat,
    lng: b.lng,
    priceMin: b.priceMin ?? null,
    priceMax: b.priceMax ?? null,
    tel: b.tel ?? null,
    image: b.image ?? null,
    images: b.images ?? [],
    isHidden: false,
    source: 'manual',
  });
  if (b.placeId) {
    const place = await Place.findOne({ _id: b.placeId, isHidden: false });
    if (!place) throw new ApiError(404, 'NOT_FOUND', '여행지를 찾을 수 없습니다');
    place.stayIds.push(_id);
    await place.save();
  }
  res.status(201).json({ data: { stay: toAdminStay(stay) } });
});

router.put('/restaurants/:id', async (req, res) => {
  const doc = await Restaurant.findById(req.params.id);
  if (!doc) throw new ApiError(404, 'NOT_FOUND', '맛집을 찾을 수 없습니다');
  const b = req.body ?? {};
  for (const key of [
    'name',
    'menu',
    'address',
    'lat',
    'lng',
    'priceMin',
    'priceMax',
    'tel',
    'image',
    'images',
    'isHidden',
  ]) {
    if (key in b) doc[key] = b[key];
  }
  await doc.save();
  res.json({ data: { restaurant: toAdminRestaurant(doc) } });
});

router.put('/stays/:id', async (req, res) => {
  const doc = await Stay.findById(req.params.id);
  if (!doc) throw new ApiError(404, 'NOT_FOUND', '숙소를 찾을 수 없습니다');
  const b = req.body ?? {};
  for (const key of [
    'name',
    'type',
    'address',
    'lat',
    'lng',
    'priceMin',
    'priceMax',
    'tel',
    'image',
    'images',
    'isHidden',
  ]) {
    if (key in b) doc[key] = b[key];
  }
  await doc.save();
  res.json({ data: { stay: toAdminStay(doc) } });
});

// —— blog-links ——
router.get('/blog-links', async (req, res) => {
  const { targetType, targetId } = req.query;
  if (!targetType || !targetId) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'targetType과 targetId가 필요합니다');
  }
  const items = await BlogLink.find({ targetType, targetId }).sort({ createdAt: -1 });
  res.json({ data: { items: items.map(toAdminBlogLink) } });
});

router.post('/blog-links', validateBlogLink, async (req, res) => {
  const { targetType, targetId, url, title } = req.body;
  const Model = targetType === 'restaurant' ? Restaurant : Stay;
  const target = await Model.findById(targetId);
  if (!target) throw new ApiError(404, 'NOT_FOUND', '대상을 찾을 수 없습니다');
  const blogLink = await BlogLink.create({
    targetType,
    targetId,
    url,
    title,
    userId: req.user.id,
  });
  res.status(201).json({ data: { blogLink: toAdminBlogLink(blogLink) } });
});

router.delete('/blog-links/:id', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    throw new ApiError(404, 'NOT_FOUND', '글을 찾을 수 없습니다');
  }
  const link = await BlogLink.findByIdAndDelete(req.params.id);
  if (!link) throw new ApiError(404, 'NOT_FOUND', '글을 찾을 수 없습니다');
  res.json({ data: { id: req.params.id } });
});

// —— records ——
router.get('/records', async (req, res) => {
  const page = Number(req.query.page) || 1;
  const filter = { isPublic: true };
  if (req.query.hidden === 'true') filter.isHiddenByAdmin = true;
  else filter.isHiddenByAdmin = false;

  // 같은 시각에 만든 글이 페이지마다 겹치거나 빠지지 않게 _id로 순서를 고정
  const docs = await Record.find(filter)
    .sort({ createdAt: -1, _id: -1 })
    .skip((page - 1) * 20)
    .limit(21);
  const hasMore = docs.length > 20;
  const slice = docs.slice(0, 20);
  const users = await User.find({ _id: trusted({ $in: slice.map((r) => r.userId) }) });
  const userMap = new Map(users.map((u) => [String(u._id), u]));
  res.json({
    data: {
      items: slice.map((r) => toAdminRecord(r, userMap.get(String(r.userId)))),
      page,
      hasMore,
    },
  });
});

router.patch('/records/:id', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    throw new ApiError(404, 'NOT_FOUND', '앨범을 찾을 수 없습니다');
  }
  const record = await Record.findById(req.params.id);
  if (!record || !record.isPublic) {
    throw new ApiError(404, 'NOT_FOUND', '앨범을 찾을 수 없습니다');
  }
  const b = req.body ?? {};
  if ('isHiddenByAdmin' in b) {
    if (typeof b.isHiddenByAdmin !== 'boolean') {
      throw new ApiError(400, 'VALIDATION_ERROR', 'isHiddenByAdmin을 확인해 주세요');
    }
    record.isHiddenByAdmin = b.isHiddenByAdmin;
  }
  if ('placeId' in b) {
    if (record.placeId != null) {
      throw new ApiError(400, 'VALIDATION_ERROR', '이미 여행지에 연결된 앨범입니다');
    }
    const place = await Place.findOne({ _id: b.placeId, isHidden: false });
    if (!place) throw new ApiError(404, 'NOT_FOUND', '여행지를 찾을 수 없습니다');
    record.placeId = String(place._id);
    record.placeName = place.name;
    record.region = place.region;
  }
  await record.save();
  const user = await User.findById(record.userId);
  res.json({ data: { record: toAdminRecord(record, user) } });
});

// —— users ——
router.get('/users', async (_req, res) => {
  const items = await User.find().sort({ createdAt: 1 });
  res.json({ data: { items: items.map(toAdminUser) } });
});

router.patch('/users/:id', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    throw new ApiError(404, 'NOT_FOUND', '회원을 찾을 수 없습니다');
  }
  if (req.params.id === req.user.id) {
    throw new ApiError(400, 'VALIDATION_ERROR', '자기 계정은 막을 수 없습니다');
  }
  if (typeof req.body?.isBlocked !== 'boolean') {
    throw new ApiError(400, 'VALIDATION_ERROR', 'isBlocked를 확인해 주세요');
  }
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'NOT_FOUND', '회원을 찾을 수 없습니다');
  user.isBlocked = req.body.isBlocked;
  await user.save();
  res.json({ data: { user: toAdminUser(user) } });
});

export default router;
