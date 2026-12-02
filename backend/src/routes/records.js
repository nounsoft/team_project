import { Router } from 'express';
import mongoose from 'mongoose';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import { writeLimiter } from '../middleware/rateLimit.js';
import { validatePublicRecords, validateRecordBody } from '../middleware/validate.js';
import { Place } from '../models/Place.js';
import { Record } from '../models/Record.js';
import { User } from '../models/User.js';
import { fromDateString } from '../utils/date.js';
import { ApiError } from '../utils/errors.js';
import { trusted } from '../utils/filter.js';
import { toRecord, toReview } from '../utils/serialize.js';

const router = Router();
const PAGE_SIZE = 20;

async function isStoryVisible(record) {
  if (!record.isPublic || record.isHiddenByAdmin) return false;
  const user = await User.findById(record.userId);
  if (!user || user.isBlocked) return false;
  if (record.placeId) {
    const place = await Place.findById(record.placeId);
    if (!place || place.isHidden) return false;
  }
  return true;
}

/** /me · /public 을 /:id 보다 먼저 */
router.get('/me', requireAuth(), async (req, res) => {
  const records = await Record.find({ userId: req.user.id }).sort({ visitedAt: -1 });
  const placeIds = records.map((r) => r.placeId).filter(Boolean);
  const places = await Place.find({ _id: trusted({ $in: placeIds }) });
  const placeMap = new Map(places.map((p) => [String(p._id), p]));

  const items = records.map((r) => {
    const base = toRecord(r);
    if (!r.placeId) return { ...base, place: null };
    const p = placeMap.get(r.placeId);
    return {
      ...base,
      place: p
        ? { id: String(p._id), name: p.name, region: p.region, image: p.image ?? null }
        : null,
    };
  });

  res.json({ data: { items } });
});

router.get('/public', optionalAuth, validatePublicRecords, async (req, res) => {
  const page = Number(req.query.page) || 1;
  const filter = { isPublic: true, isHiddenByAdmin: false };
  if (req.query.region) filter.region = req.query.region;

  // 같은 시각에 만든 글(시연 데이터 등)이 페이지마다 겹치거나 빠지지 않게 _id로 순서를 고정
  const candidates = await Record.find(filter)
    .sort({ createdAt: -1, _id: -1 })
    .limit(page * PAGE_SIZE + 1);

  const userIds = [...new Set(candidates.map((r) => String(r.userId)))];
  const users = await User.find({ _id: trusted({ $in: userIds }) });
  const userMap = new Map(users.map((u) => [String(u._id), u]));

  const placeIds = [...new Set(candidates.map((r) => r.placeId).filter(Boolean))];
  const places = await Place.find({ _id: trusted({ $in: placeIds }) });
  const placeMap = new Map(places.map((p) => [String(p._id), p]));

  const visible = candidates.filter((r) => {
    const u = userMap.get(String(r.userId));
    if (!u || u.isBlocked) return false;
    if (r.placeId) {
      const p = placeMap.get(r.placeId);
      if (!p || p.isHidden) return false;
    }
    return true;
  });

  const slice = visible.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  // hasMore: 다음 쪽이 있는지 — 21개 읽어 판단 대신 필터 후 길이로 판단
  const hasMore = visible.length > page * PAGE_SIZE;

  res.json({
    data: {
      items: slice.map((r) => toReview(r, userMap.get(String(r.userId)).nickname)),
      page,
      hasMore,
    },
  });
});

router.post('/', requireAuth(), writeLimiter, validateRecordBody, async (req, res) => {
  const body = req.body;
  const record = await Record.create({
    userId: req.user.id,
    placeId: body.placeId,
    placeName: body.placeName,
    region: body.region,
    title: body.title ?? '',
    visitedAt: fromDateString(body.visitedAt),
    rating: body.rating,
    text: body.text ?? '',
    images: body.images ?? [],
    restaurants: body.restaurants ?? [],
    stays: body.stays ?? [],
    isPublic: body.isPublic,
    isHiddenByAdmin: false,
    expenses: body.expenses ?? [],
  });
  // 다녀왔으니 찜에서 뺀다(api.md 5절)
  if (record.placeId) {
    await User.updateOne({ _id: req.user.id }, { $pull: { wishPlaceIds: record.placeId } });
  }
  res.status(201).json({ data: { record: toRecord(record) } });
});

router.put('/:id', requireAuth(), validateRecordBody, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    throw new ApiError(404, 'NOT_FOUND', '앨범을 찾을 수 없습니다');
  }
  const record = await Record.findById(req.params.id);
  if (!record) throw new ApiError(404, 'NOT_FOUND', '앨범을 찾을 수 없습니다');
  if (String(record.userId) !== req.user.id) {
    throw new ApiError(403, 'FORBIDDEN', '본인 앨범만 수정할 수 있습니다');
  }

  const body = req.body;
  const fields = [
    'title',
    'visitedAt',
    'rating',
    'text',
    'images',
    'restaurants',
    'stays',
    'isPublic',
    'expenses',
  ];
  for (const key of fields) {
    if (!(key in body)) continue;
    if (key === 'visitedAt') record.visitedAt = fromDateString(body.visitedAt);
    else record[key] = body[key];
  }
  if ('placeId' in body) {
    record.placeId = body.placeId;
    record.placeName = body.placeName;
    record.region = body.region;
  }

  await record.save();
  // 여행지에 연결했으면 찜에서 뺀다(api.md 5절)
  if ('placeId' in body && body.placeId) {
    await User.updateOne({ _id: req.user.id }, { $pull: { wishPlaceIds: body.placeId } });
  }
  res.json({ data: { record: toRecord(record) } });
});

router.delete('/:id', requireAuth({ allowBlocked: true }), async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    throw new ApiError(404, 'NOT_FOUND', '앨범을 찾을 수 없습니다');
  }
  const record = await Record.findById(req.params.id);
  if (!record) throw new ApiError(404, 'NOT_FOUND', '앨범을 찾을 수 없습니다');
  if (String(record.userId) !== req.user.id) {
    throw new ApiError(403, 'FORBIDDEN', '본인 앨범만 삭제할 수 있습니다');
  }
  await record.deleteOne();
  res.json({ data: { id: req.params.id } });
});

router.get('/:id', optionalAuth, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    throw new ApiError(404, 'NOT_FOUND', '앨범을 찾을 수 없습니다');
  }
  const record = await Record.findById(req.params.id);
  if (!record) throw new ApiError(404, 'NOT_FOUND', '앨범을 찾을 수 없습니다');

  const isMine = req.user && String(record.userId) === req.user.id;
  if (isMine) {
    return res.json({ data: { record: toRecord(record), isMine: true } });
  }

  const author = await User.findById(record.userId);
  const isAdmin = req.user?.role === 'admin';

  // 관리자는 숨긴 공개 앨범도 Review로 봄
  if (isAdmin && record.isPublic) {
    return res.json({
      data: { record: toReview(record, author?.nickname ?? ''), isMine: false },
    });
  }

  if (await isStoryVisible(record)) {
    return res.json({
      data: { record: toReview(record, author.nickname), isMine: false },
    });
  }

  throw new ApiError(404, 'NOT_FOUND', '앨범을 찾을 수 없습니다');
});

export default router;
