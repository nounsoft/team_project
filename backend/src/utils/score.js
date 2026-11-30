/**
 * 추천 점수: 목적 3 + 연령대 2 + 동행 1 (만점 6)
 * 동행을 안 고르면 동행 점수 0
 */
export function scorePlace(place, { age, purpose, companion }) {
  let score = 0;
  if (place.purposes?.includes(purpose)) score += 3;
  if (place.ages?.includes(age)) score += 2;
  if (companion && place.companions?.includes(companion)) score += 1;
  return score;
}

/**
 * items: 연령대·목적 둘 다 일치
 * similar: items < 3일 때 하나만 일치, 최대 6곳
 * 정렬: 점수 내림차순 → 이름 가나다순
 */
export function recommend(
  places,
  { age, purpose, companion },
  visitedIds = new Set(),
  includeVisited = false,
) {
  const scored = places
    .filter((p) => includeVisited || !visitedIds.has(String(p._id ?? p.id)))
    .map((place) => {
      const ageOk = place.ages?.includes(age);
      const purposeOk = place.purposes?.includes(purpose);
      return {
        place,
        score: scorePlace(place, { age, purpose, companion }),
        ageOk: !!ageOk,
        purposeOk: !!purposeOk,
      };
    });

  const byScoreThenName = (a, b) =>
    b.score - a.score || String(a.place.name).localeCompare(String(b.place.name), 'ko');

  const items = scored.filter((s) => s.ageOk && s.purposeOk).sort(byScoreThenName);

  const similar =
    items.length >= 3
      ? []
      : scored
          .filter((s) => s.ageOk !== s.purposeOk)
          .sort(byScoreThenName)
          .slice(0, 6);

  return {
    items: items.map(({ place, score }) => ({ place, score })),
    similar: similar.map(({ place, score }) => ({ place, score })),
  };
}
