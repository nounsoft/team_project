import { toDateString } from './date.js';

function idOf(doc) {
  return String(doc._id ?? doc.id);
}

function iso(value) {
  if (!value) return value;
  if (value instanceof Date) return value.toISOString();
  return value;
}

export function toUser(user) {
  return {
    id: idOf(user),
    email: user.email,
    nickname: user.nickname,
    ageGroup: user.ageGroup,
    role: user.role,
  };
}

export function toPlaceSummary(
  place,
  { score = 0, visited = false, wished = false, distanceKm } = {},
) {
  const out = {
    id: idOf(place),
    name: place.name,
    summary: place.summary,
    region: place.region,
    image: place.image ?? null,
    ages: place.ages ?? [],
    purposes: place.purposes ?? [],
    companions: place.companions ?? [],
    score,
    visited,
    wished,
  };
  if (distanceKm != null) out.distanceKm = distanceKm;
  return out;
}

export function toPlaceDetail(place) {
  return {
    id: idOf(place),
    name: place.name,
    summary: place.summary,
    description: place.description,
    region: place.region,
    address: place.address,
    lat: place.lat,
    lng: place.lng,
    hours: place.hours ?? null,
    tel: place.tel ?? null,
    fee: place.fee ?? null,
    image: place.image ?? null,
    images: place.images ?? [],
    ages: place.ages ?? [],
    purposes: place.purposes ?? [],
    companions: place.companions ?? [],
    priceDate: place.priceDate ?? null,
  };
}

export function toRestaurant(r, distanceKm) {
  const out = {
    id: idOf(r),
    name: r.name,
    menu: r.menu ?? null,
    priceMin: r.priceMin ?? null,
    priceMax: r.priceMax ?? null,
    image: r.image ?? null,
    images: r.images ?? [],
    tel: r.tel ?? null,
    blogLinks: r.blogLinks ?? [],
    address: r.address,
    lat: r.lat,
    lng: r.lng,
  };
  if (distanceKm != null) out.distanceKm = distanceKm;
  return out;
}

export function toStay(s, distanceKm) {
  const out = {
    id: idOf(s),
    name: s.name,
    type: s.type,
    priceMin: s.priceMin ?? null,
    priceMax: s.priceMax ?? null,
    image: s.image ?? null,
    images: s.images ?? [],
    tel: s.tel ?? null,
    blogLinks: s.blogLinks ?? [],
    address: s.address,
    lat: s.lat,
    lng: s.lng,
  };
  if (distanceKm != null) out.distanceKm = distanceKm;
  return out;
}

export function toRecord(record) {
  return {
    id: idOf(record),
    placeId: record.placeId ?? null,
    placeName: record.placeName,
    region: record.region,
    title: record.title ?? '',
    visitedAt: record.visitedAt instanceof Date ? toDateString(record.visitedAt) : record.visitedAt,
    rating: record.rating,
    text: record.text ?? '',
    images: record.images ?? [],
    restaurants: record.restaurants ?? [],
    stays: record.stays ?? [],
    isPublic: record.isPublic,
    isHiddenByAdmin: record.isHiddenByAdmin,
    expenses: record.expenses ?? [],
    createdAt: iso(record.createdAt),
    updatedAt: iso(record.updatedAt),
  };
}

export function toReview(record, nickname) {
  return {
    id: idOf(record),
    nickname,
    title: record.title ?? '',
    placeId: record.placeId ?? null,
    placeName: record.placeName,
    region: record.region,
    rating: record.rating,
    text: record.text ?? '',
    images: record.images ?? [],
    restaurants: record.restaurants ?? [],
    stays: record.stays ?? [],
    visitedAt: record.visitedAt instanceof Date ? toDateString(record.visitedAt) : record.visitedAt,
    createdAt: iso(record.createdAt),
  };
}

export function toAdminPlace(place) {
  return {
    ...toPlaceDetail(place),
    restaurantIds: place.restaurantIds ?? [],
    stayIds: place.stayIds ?? [],
    isHidden: place.isHidden,
    source: place.source,
  };
}

export function toAdminRestaurant(r) {
  return {
    id: idOf(r),
    name: r.name,
    menu: r.menu ?? null,
    priceMin: r.priceMin ?? null,
    priceMax: r.priceMax ?? null,
    image: r.image ?? null,
    images: r.images ?? [],
    tel: r.tel ?? null,
    address: r.address,
    lat: r.lat,
    lng: r.lng,
    isHidden: r.isHidden,
    source: r.source,
  };
}

export function toAdminStay(s) {
  return {
    id: idOf(s),
    name: s.name,
    type: s.type,
    priceMin: s.priceMin ?? null,
    priceMax: s.priceMax ?? null,
    image: s.image ?? null,
    images: s.images ?? [],
    tel: s.tel ?? null,
    address: s.address,
    lat: s.lat,
    lng: s.lng,
    isHidden: s.isHidden,
    source: s.source,
  };
}

export function toAdminBlogLink(link) {
  return {
    id: idOf(link),
    targetType: link.targetType,
    targetId: link.targetId,
    url: link.url,
    title: link.title,
    createdAt: iso(link.createdAt),
  };
}

export function toAdminRecord(record, user) {
  return {
    ...toReview(record, user?.nickname ?? ''),
    isHiddenByAdmin: record.isHiddenByAdmin,
    user: {
      id: idOf(user),
      nickname: user.nickname,
      isBlocked: user.isBlocked,
    },
  };
}

export function toAdminUser(user) {
  return {
    id: idOf(user),
    email: user.email,
    nickname: user.nickname,
    ageGroup: user.ageGroup,
    role: user.role,
    isBlocked: user.isBlocked,
    createdAt: iso(user.createdAt),
  };
}
