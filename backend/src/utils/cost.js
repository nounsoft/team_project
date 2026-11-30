/**
 * 예상 비용: perPerson(입장료+식사3끼) / stay(객실 1박)
 * priceMin·priceMax 한쪽만 있으면 남은 값으로 대체해 min <= max 유지
 */
export function estimateCost(place, restaurants, stays) {
  const missing = [];

  let fee = place.fee;
  if (fee == null) {
    fee = 0;
    missing.push('fee');
  }

  const foodMins = restaurants.map((r) => r.priceMin).filter((n) => n != null);
  const foodMaxs = restaurants.map((r) => r.priceMax).filter((n) => n != null);
  const hasFood = foodMins.length > 0 || foodMaxs.length > 0;
  if (!hasFood) missing.push('food');

  const stayMins = stays.map((s) => s.priceMin).filter((n) => n != null);
  const stayMaxs = stays.map((s) => s.priceMax).filter((n) => n != null);
  const hasStay = stayMins.length > 0 || stayMaxs.length > 0;
  if (!hasStay) missing.push('stay');

  const foodMin = hasFood
    ? foodMins.length
      ? Math.min(...foodMins)
      : Math.min(...foodMaxs)
    : 0;
  const foodMax = hasFood
    ? foodMaxs.length
      ? Math.max(...foodMaxs)
      : Math.max(...foodMins)
    : 0;

  return {
    perPerson: {
      min: fee + foodMin * 3,
      max: fee + foodMax * 3,
    },
    stay: hasStay
      ? {
          min: stayMins.length ? Math.min(...stayMins) : Math.min(...stayMaxs),
          max: stayMaxs.length ? Math.max(...stayMaxs) : Math.max(...stayMins),
        }
      : null,
    missing,
    priceDate: place.priceDate ?? null,
  };
}
