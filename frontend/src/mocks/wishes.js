// docs/api.md 5절 찜을 흉내 낸다
import { db, fail, requireUser, toSummary, visitedIds, wait } from './store.js';

export async function getWishes() {
  await wait();
  const user = requireUser();
  const visited = visitedIds(user);
  const items = [...user.wishPlaceIds]
    .reverse()
    .map((id) => db.places.find((p) => p.id === id && !p.isHidden))
    .filter(Boolean)
    .map((p) => toSummary(p, { visited: visited.has(p.id), wished: true }));
  return { items };
}

export async function addWish(placeId) {
  await wait(150);
  const user = requireUser();
  if (!db.places.some((p) => p.id === placeId && !p.isHidden))
    fail(404, 'NOT_FOUND', '여행지를 찾을 수 없습니다');
  if (!user.wishPlaceIds.includes(placeId)) {
    if (user.wishPlaceIds.length >= 100)
      fail(400, 'VALIDATION_ERROR', '찜은 100곳까지 할 수 있습니다');
    user.wishPlaceIds.push(placeId);
  }
  return { placeId, wished: true };
}

export async function removeWish(placeId) {
  await wait(150);
  const user = requireUser();
  user.wishPlaceIds = user.wishPlaceIds.filter((id) => id !== placeId);
  return { placeId, wished: false };
}
