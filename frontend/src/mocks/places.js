// db/schema.md "3. 계산 규칙"을 그대로 흉내 낸다
import {
  byNewest,
  currentUser,
  db,
  distanceKm,
  fail,
  isStory,
  toReview,
  toSummary,
  visitedIds,
  wait,
  wishedIds,
} from './store.js';

const byScoreThenName = (a, b) => b.score - a.score || a.name.localeCompare(b.name, 'ko');

export async function getRecommendations({ age, purpose, companion, includeVisited }) {
  await wait();
  if (!age || !purpose) fail(400, 'VALIDATION_ERROR', '연령대와 여행 목적을 골라 주세요');
  const user = currentUser();
  const visited = visitedIds(user);
  const hideVisited = user && includeVisited !== 'true';

  const scored = db.places
    .filter((p) => !p.isHidden && !(hideVisited && visited.has(p.id)))
    .map((p) => {
      const ageOk = p.ages.includes(age);
      const purposeOk = p.purposes.includes(purpose);
      const score =
        (purposeOk ? 3 : 0) +
        (ageOk ? 2 : 0) +
        (companion && p.companions.includes(companion) ? 1 : 0);
      return { place: p, ageOk, purposeOk, score };
    });
  const wished = wishedIds(user);
  // (api.md v6·v7) 추천 결과에는 상세와 같은 cost와 좌표를 붙인다
  const summary = ({ place, score }) => ({
    ...toSummary(place, { score, visited: visited.has(place.id), wished: wished.has(place.id) }),
    cost: estimateCost(
      place,
      withDistance(db.restaurants, place.restaurantIds, place, 'restaurant'),
      withDistance(db.stays, place.stayIds, place, 'stay'),
    ),
    lat: place.lat, // (api.md v7) 지도용 좌표
    lng: place.lng,
  });

  const items = scored
    .filter((s) => s.ageOk && s.purposeOk)
    .map(summary)
    .sort(byScoreThenName);
  const similar =
    items.length >= 3
      ? []
      : scored
          .filter((s) => s.ageOk !== s.purposeOk)
          .map(summary)
          .sort(byScoreThenName)
          .slice(0, 6);
  return { items, similar };
}

export async function searchPlaces({ q, region }) {
  await wait(150);
  const text = String(q ?? '').trim();
  if (!text || text.length > 30) fail(400, 'VALIDATION_ERROR', '검색어를 1~30자로 입력해 주세요');
  const items = db.places
    .filter((p) => !p.isHidden && p.name.includes(text) && (!region || p.region === region))
    .sort((a, b) => a.name.localeCompare(b.name, 'ko'))
    .slice(0, 20)
    .map(({ id, name, region: r, image }) => ({ id, name, region: r, image }));
  return { items };
}

function withDistance(list, ids, place, kind) {
  return ids
    .map((id) => list.find((x) => x.id === id))
    .filter((x) => x && !x.isHidden)
    .map(({ isHidden: _h, source: _s, ...x }) => ({
      ...x,
      blogLinks: db.blogLinks
        .filter((l) => l.targetType === kind && l.targetId === x.id)
        .sort(byNewest)
        .slice(0, 3)
        .map(({ id, title, url }) => ({ id, title, url })),
      distanceKm: distanceKm(place, x),
    }))
    .sort((a, b) => a.distanceKm - b.distanceKm);
}

function estimateCost(place, restaurants, stays) {
  const missing = [];
  const fee = place.fee ?? (missing.push('fee'), 0);
  const mins = restaurants.map((r) => r.priceMin).filter((n) => n != null);
  const maxs = restaurants.map((r) => r.priceMax).filter((n) => n != null);
  const hasFood = mins.length || maxs.length;
  if (!hasFood) missing.push('food');
  const stayMins = stays.map((s) => s.priceMin).filter((n) => n != null);
  const stayMaxs = stays.map((s) => s.priceMax).filter((n) => n != null);
  const hasStay = stayMins.length || stayMaxs.length;
  if (!hasStay) missing.push('stay');
  // priceMin·priceMax 중 한쪽만 있으면 남은 값으로 대체해 min <= max를 유지한다(db/schema.md 3절)
  return {
    perPerson: {
      min: fee + (hasFood ? (mins.length ? Math.min(...mins) : Math.min(...maxs)) * 3 : 0),
      max: fee + (hasFood ? (maxs.length ? Math.max(...maxs) : Math.max(...mins)) * 3 : 0),
    },
    stay: hasStay
      ? {
          min: stayMins.length ? Math.min(...stayMins) : Math.min(...stayMaxs),
          max: stayMaxs.length ? Math.max(...stayMaxs) : Math.max(...stayMins),
        }
      : null,
    missing,
    priceDate: place.priceDate,
  };
}

export async function getPlace(id) {
  await wait();
  const place = db.places.find((p) => p.id === id && !p.isHidden);
  if (!place) fail(404, 'NOT_FOUND', '여행지를 찾을 수 없습니다');
  const user = currentUser();
  const visited = visitedIds(user);
  const wished = wishedIds(user);
  const restaurants = withDistance(db.restaurants, place.restaurantIds, place, 'restaurant');
  const stays = withDistance(db.stays, place.stayIds, place, 'stay');
  const nearby = db.places
    .filter((p) => p.id !== place.id && !p.isHidden)
    .map((p) => ({
      ...toSummary(p, { visited: visited.has(p.id), wished: wished.has(p.id) }),
      distanceKm: distanceKm(place, p),
    }))
    .filter((p) => p.distanceKm <= 50)
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, 3);
  const reviews = db.records
    .filter((r) => r.placeId === place.id && isStory(r))
    .sort(byNewest)
    .slice(0, 20)
    .map(toReview);
  const { restaurantIds: _r, stayIds: _s, isHidden: _h, source: _src, ...detail } = place;
  return {
    place: detail,
    restaurants,
    stays,
    nearby,
    cost: estimateCost(place, restaurants, stays),
    reviews,
    visited: visited.has(place.id),
    wished: wished.has(place.id),
    crowd: [], // 가짜 모드에는 혼잡도 예측 데이터가 없다(api.md v5: 없으면 [])
  };
}
