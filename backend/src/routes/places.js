import { Router } from 'express';
import mongoose from 'mongoose';
import { optionalAuth } from '../middleware/auth.js';
import { validateRecommend, validateSearch } from '../middleware/validate.js';
import { BlogLink } from '../models/BlogLink.js';
import { Place } from '../models/Place.js';
import { Record } from '../models/Record.js';
import { Restaurant } from '../models/Restaurant.js';
import { Stay } from '../models/Stay.js';
import { User } from '../models/User.js';
import { estimateCost } from '../utils/cost.js';
import { upcomingCrowd } from '../utils/date.js';
import { haversineKm } from '../utils/distance.js';
import { ApiError } from '../utils/errors.js';
import { trusted } from '../utils/filter.js';
import { recommend } from '../utils/score.js';
import {
  toPlaceDetail,
  toPlaceSummary,
  toRestaurant,
  toReview,
  toStay,
} from '../utils/serialize.js';

const router = Router();

function escapeRegex(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// 찜한 여행지(api.md v5). 로그인하지 않았으면 빈 Set
async function wishedPlaceIds(userId) {
  if (!userId) return new Set();
  const user = await User.findById(userId).select('wishPlaceIds');
  return new Set(user?.wishPlaceIds ?? []);
}

async function visitedPlaceIds(userId) {
  if (!userId) return new Set();
  const rows = await Record.find({
    userId,
    placeId: trusted({ $ne: null }),
  }).select('placeId');
  return new Set(rows.map((r) => r.placeId));
}

/** /recommend · /search 를 /:id 보다 먼저 선언 */
router.get('/recommend', optionalAuth, validateRecommend, async (req, res) => {
  const { age, purpose, companion, includeVisited } = req.query;
  const places = await Place.find({ isHidden: false });
  const visited = await visitedPlaceIds(req.user?.id);
  const wished = await wishedPlaceIds(req.user?.id);
  const { items, similar } = recommend(
    places,
    { age, purpose, companion: companion || undefined },
    visited,
    includeVisited === 'true',
  );

  // (api.md v6) 예산 필터용 cost. 결과에 나온 여행지의 맛집·숙소를 한 번에 읽어 상세와 같은 규칙으로 계산
  const shown = [...items, ...similar].map(({ place }) => place);
  const [restaurants, stays] = await Promise.all([
    Restaurant.find({
      _id: trusted({ $in: shown.flatMap((p) => p.restaurantIds ?? []) }),
      isHidden: false,
    }),
    Stay.find({ _id: trusted({ $in: shown.flatMap((p) => p.stayIds ?? []) }), isHidden: false }),
  ]);
  const restById = new Map(restaurants.map((r) => [String(r._id), r]));
  const stayById = new Map(stays.map((s) => [String(s._id), s]));
  const pick = (ids, byId) => (ids ?? []).map((id) => byId.get(String(id))).filter(Boolean);

  const summary = (place, score) => ({
    ...toPlaceSummary(place, {
      score,
      visited: visited.has(String(place._id)),
      wished: wished.has(String(place._id)),
    }),
    cost: estimateCost(place, pick(place.restaurantIds, restById), pick(place.stayIds, stayById)),
    // (api.md v7) 추천 결과 지도용 좌표. 없으면 화면이 여행지마다 상세를 따로 불러 느렸다
    lat: place.lat,
    lng: place.lng,
  });

  res.json({
    data: {
      items: items.map(({ place, score }) => summary(place, score)),
      similar: similar.map(({ place, score }) => summary(place, score)),
    },
  });
});

router.get('/search', validateSearch, async (req, res) => {
  const { q, region } = req.query;
  const filter = {
    isHidden: false,
    name: trusted({ $regex: escapeRegex(q), $options: 'i' }),
  };
  if (region) filter.region = region;

  const places = await Place.find(filter).sort({ name: 1 }).limit(20);
  res.json({
    data: {
      items: places.map((p) => ({
        id: String(p._id),
        name: p.name,
        region: p.region,
        image: p.image ?? null,
      })),
    },
  });
});

router.get('/:id', optionalAuth, async (req, res) => {
  const place = await Place.findOne({ _id: req.params.id, isHidden: false });
  if (!place) {
    throw new ApiError(404, 'NOT_FOUND', '여행지를 찾을 수 없습니다');
  }

  const visited = await visitedPlaceIds(req.user?.id);
  const wished = await wishedPlaceIds(req.user?.id);

  const [restaurants, stays] = await Promise.all([
    Restaurant.find({
      _id: trusted({ $in: place.restaurantIds }),
      isHidden: false,
    }),
    Stay.find({
      _id: trusted({ $in: place.stayIds }),
      isHidden: false,
    }),
  ]);

  const restIds = restaurants.map((r) => String(r._id));
  const stayIds = stays.map((s) => String(s._id));
  // $or 키 자체도 $로 시작하므로 배열 값을 trusted로 감싼다
  const links = await BlogLink.find({
    $or: trusted([
      { targetType: 'restaurant', targetId: trusted({ $in: restIds }) },
      { targetType: 'stay', targetId: trusted({ $in: stayIds }) },
    ]),
  }).sort({ createdAt: -1 });

  const linksFor = (type, id) =>
    links
      .filter((l) => l.targetType === type && l.targetId === id)
      .slice(0, 3)
      .map((l) => ({ id: String(l._id), title: l.title, url: l.url }));

  const restaurantsOut = restaurants
    .map((r) => {
      const distanceKm = haversineKm(place, r);
      return {
        ...toRestaurant(r, distanceKm),
        blogLinks: linksFor('restaurant', String(r._id)),
      };
    })
    .sort((a, b) => a.distanceKm - b.distanceKm);

  const staysOut = stays
    .map((s) => {
      const distanceKm = haversineKm(place, s);
      return {
        ...toStay(s, distanceKm),
        blogLinks: linksFor('stay', String(s._id)),
      };
    })
    .sort((a, b) => a.distanceKm - b.distanceKm);

  const others = await Place.find({
    _id: trusted({ $ne: place._id }),
    isHidden: false,
  });
  const nearby = others
    .map((p) => {
      const distanceKm = haversineKm(place, p);
      return toPlaceSummary(p, {
        score: 0,
        visited: visited.has(String(p._id)),
        wished: wished.has(String(p._id)),
        distanceKm,
      });
    })
    .filter((p) => p.distanceKm <= 50)
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, 3);

  const reviewDocs = await Record.find({
    placeId: String(place._id),
    isPublic: true,
    isHiddenByAdmin: false,
  })
    .sort({ createdAt: -1 })
    .limit(20);

  const userIds = [...new Set(reviewDocs.map((r) => String(r.userId)))];
  const users = await User.find({
    _id: trusted({ $in: userIds.map((id) => new mongoose.Types.ObjectId(id)) }),
  });
  const userMap = new Map(users.map((u) => [String(u._id), u]));

  const reviews = reviewDocs
    .filter((r) => {
      const u = userMap.get(String(r.userId));
      return u && !u.isBlocked;
    })
    .map((r) => toReview(r, userMap.get(String(r.userId)).nickname));

  res.json({
    data: {
      place: toPlaceDetail(place),
      restaurants: restaurantsOut,
      stays: staysOut,
      nearby,
      cost: estimateCost(place, restaurants, stays),
      reviews,
      visited: visited.has(String(place._id)),
      wished: wished.has(String(place._id)),
      crowd: upcomingCrowd(place.crowd),
    },
  });
});

export default router;
