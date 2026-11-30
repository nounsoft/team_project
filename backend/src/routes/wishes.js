import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { Place } from '../models/Place.js';
import { Record } from '../models/Record.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/errors.js';
import { trusted } from '../utils/filter.js';
import { toPlaceSummary } from '../utils/serialize.js';

// 찜(가고 싶어요). docs/api.md 5절(v5), db/schema.md users.wishPlaceIds(v8)
const router = Router();
const MAX_WISHES = 100;

function placeIdOf(req) {
  const id = req.params.placeId;
  if (typeof id !== 'string' || id.length < 1 || id.length > 50) {
    throw new ApiError(400, 'VALIDATION_ERROR', '여행지 id를 확인해 주세요');
  }
  return id;
}

router.get('/', requireAuth(), async (req, res) => {
  const user = await User.findById(req.user.id).select('wishPlaceIds');
  const ids = user?.wishPlaceIds ?? [];
  const places = await Place.find({ _id: trusted({ $in: ids }), isHidden: false });
  const byId = new Map(places.map((p) => [String(p._id), p]));
  const records = await Record.find({ userId: req.user.id, placeId: trusted({ $in: ids }) }).select(
    'placeId',
  );
  const visited = new Set(records.map((r) => r.placeId));
  const items = [...ids]
    .reverse() // 최근에 찜한 순
    .map((id) => byId.get(id))
    .filter(Boolean)
    .map((p) => toPlaceSummary(p, { visited: visited.has(String(p._id)), wished: true }));
  res.json({ data: { items } });
});

router.put('/:placeId', requireAuth(), async (req, res) => {
  const placeId = placeIdOf(req);
  const place = await Place.findOne({ _id: placeId, isHidden: false });
  if (!place) throw new ApiError(404, 'NOT_FOUND', '여행지를 찾을 수 없습니다');
  const user = await User.findById(req.user.id).select('wishPlaceIds');
  const ids = user?.wishPlaceIds ?? [];
  if (!ids.includes(placeId)) {
    if (ids.length >= MAX_WISHES) {
      throw new ApiError(400, 'VALIDATION_ERROR', '찜은 100곳까지 할 수 있습니다');
    }
    // $addToSet: 두 번 눌러도 한 번만 들어감
    await User.updateOne({ _id: req.user.id }, { $addToSet: { wishPlaceIds: placeId } });
  }
  res.json({ data: { placeId, wished: true } });
});

router.delete('/:placeId', requireAuth(), async (req, res) => {
  const placeId = placeIdOf(req);
  await User.updateOne({ _id: req.user.id }, { $pull: { wishPlaceIds: placeId } });
  res.json({ data: { placeId, wished: false } });
});

export default router;
