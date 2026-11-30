import {
  AGE_GROUPS,
  COMPANIONS,
  EXPENSE_CATEGORIES,
  isCode,
  LINK_TARGETS,
  PURPOSES,
  REGIONS,
  STAY_TYPES,
} from '../constants/codes.js';
import { Place } from '../models/Place.js';
import { todayKst } from '../utils/date.js';
import { ApiError } from '../utils/errors.js';

function assertString(value, label) {
  if (typeof value !== 'string') {
    throw new ApiError(400, 'VALIDATION_ERROR', `${label}은(는) 문자열이어야 합니다`);
  }
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function isRealDate(s) {
  if (!DATE_RE.test(s)) return false;
  const [y, m, d] = s.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

export function validateSignup(req, _res, next) {
  const { email, password, nickname, ageGroup, agreed } = req.body ?? {};
  assertString(email, '이메일');
  assertString(password, '비밀번호');
  assertString(nickname, '닉네임');
  assertString(ageGroup, '연령대');

  const normalized = email.trim().toLowerCase();
  if (!EMAIL_RE.test(normalized) || normalized.length > 100) {
    throw new ApiError(400, 'VALIDATION_ERROR', '이메일 형식을 확인해 주세요');
  }
  if (password.length < 8 || password.length > 64) {
    throw new ApiError(400, 'VALIDATION_ERROR', '비밀번호는 8~64자여야 합니다');
  }
  const nick = nickname.trim();
  if (nick.length < 2 || nick.length > 20) {
    throw new ApiError(400, 'VALIDATION_ERROR', '닉네임은 2~20자여야 합니다');
  }
  if (!isCode(AGE_GROUPS, ageGroup)) {
    throw new ApiError(400, 'VALIDATION_ERROR', '연령대를 확인해 주세요');
  }
  if (agreed !== true) {
    throw new ApiError(400, 'VALIDATION_ERROR', '개인정보 수집에 동의해 주세요');
  }
  req.body.email = normalized;
  req.body.nickname = nick;
  next();
}

export function validateLogin(req, _res, next) {
  const { email, password } = req.body ?? {};
  assertString(email, '이메일');
  assertString(password, '비밀번호');
  req.body.email = email.trim().toLowerCase();
  next();
}

export function validateRecommend(req, _res, next) {
  const { age, purpose, companion } = req.query;
  assertString(age ?? '', '연령대');
  assertString(purpose ?? '', '여행 목적');
  if (!isCode(AGE_GROUPS, age)) {
    throw new ApiError(400, 'VALIDATION_ERROR', '연령대를 확인해 주세요');
  }
  if (!isCode(PURPOSES, purpose)) {
    throw new ApiError(400, 'VALIDATION_ERROR', '여행 목적을 확인해 주세요');
  }
  if (companion != null && companion !== '') {
    assertString(companion, '동행');
    if (!isCode(COMPANIONS, companion)) {
      throw new ApiError(400, 'VALIDATION_ERROR', '동행을 확인해 주세요');
    }
  }
  next();
}

export function validateSearch(req, _res, next) {
  const { q, region } = req.query;
  // q 누락 시 q.trim()이 500이 되지 않게 먼저 문자열 확인
  assertString(q ?? '', '검색어');
  const text = String(q ?? '').trim();
  if (!text || text.length > 30) {
    throw new ApiError(400, 'VALIDATION_ERROR', '검색어를 1~30자로 입력해 주세요');
  }
  if (region != null && region !== '') {
    assertString(region, '지역');
    if (!isCode(REGIONS, region)) {
      throw new ApiError(400, 'VALIDATION_ERROR', '지역을 확인해 주세요');
    }
  }
  req.query.q = text;
  next();
}

export function validatePublicRecords(req, _res, next) {
  const { region, page } = req.query;
  if (region != null && region !== '') {
    assertString(region, '지역');
    if (!isCode(REGIONS, region)) {
      throw new ApiError(400, 'VALIDATION_ERROR', '지역을 확인해 주세요');
    }
  }
  if (page != null && page !== '') {
    const n = Number(page);
    if (!Number.isInteger(n) || n < 1) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'page는 1 이상 정수여야 합니다');
    }
  }
  next();
}

function validateImages(images) {
  if (images == null) return [];
  if (!Array.isArray(images) || images.length > 20) {
    throw new ApiError(400, 'VALIDATION_ERROR', '사진은 20장까지 올릴 수 있습니다');
  }
  const cloud = process.env.CLOUDINARY_CLOUD_NAME;
  const prefix = `https://res.cloudinary.com/${cloud}/image/upload/`;
  for (const img of images) {
    if (!img || typeof img !== 'object') {
      throw new ApiError(400, 'VALIDATION_ERROR', '사진 형식을 확인해 주세요');
    }
    assertString(img.url, '사진 주소');
    assertString(img.publicId, '사진 publicId');
    if (!img.url.startsWith(prefix)) {
      throw new ApiError(400, 'VALIDATION_ERROR', '우리 Cloudinary 사진만 올릴 수 있습니다');
    }
    if (!img.publicId.startsWith('travel-guide/records/')) {
      throw new ApiError(400, 'VALIDATION_ERROR', '사진 publicId를 확인해 주세요');
    }
  }
  return images;
}

// 앨범 경비(schema v8): 20개 이하, category 코드, amount 0~10,000,000 정수
export function validateExpenses(list) {
  if (!Array.isArray(list) || list.length > 20) {
    throw new ApiError(400, 'VALIDATION_ERROR', '경비는 20개까지 적을 수 있습니다');
  }
  return list.map((e) => {
    // 문자열을 먼저 확인한다(['food'] 같은 배열도 isCode를 통과해 버림)
    if (
      !e ||
      typeof e !== 'object' ||
      typeof e.category !== 'string' ||
      !isCode(EXPENSE_CATEGORIES, e.category)
    ) {
      throw new ApiError(400, 'VALIDATION_ERROR', '경비 항목을 확인해 주세요');
    }
    if (!Number.isInteger(e.amount) || e.amount < 0 || e.amount > 10_000_000) {
      throw new ApiError(400, 'VALIDATION_ERROR', '경비 금액은 0~1,000만 원 정수여야 합니다');
    }
    return { category: e.category, amount: e.amount };
  });
}

function validatePlaceLinks(list, label, max) {
  if (list == null) return [];
  if (!Array.isArray(list) || list.length > max) {
    throw new ApiError(400, 'VALIDATION_ERROR', `${label}은(는) ${max}개까지입니다`);
  }
  return list.map((item) => {
    if (!item || typeof item !== 'object') {
      throw new ApiError(400, 'VALIDATION_ERROR', `${label} 형식을 확인해 주세요`);
    }
    assertString(item.name, `${label} 이름`);
    const name = item.name.trim();
    if (name.length < 1 || name.length > 50) {
      throw new ApiError(400, 'VALIDATION_ERROR', `${label} 이름은 1~50자여야 합니다`);
    }
    let url = item.url ?? null;
    if (url != null) {
      assertString(url, `${label} 주소`);
      if (!url.startsWith('https://') || url.length > 500) {
        throw new ApiError(
          400,
          'VALIDATION_ERROR',
          `${label} 주소는 https://로 시작하는 500자 이하여야 합니다`,
        );
      }
    }
    return { name, url };
  });
}

/** 앨범 만들기·수정 공통 검증. placeId가 문자열이면 Place 존재 확인 */
export async function validateRecordBody(req, _res, next) {
  const body = req.body ?? {};

  if ('title' in body) {
    assertString(body.title, '제목');
    if (body.title.length > 50) {
      throw new ApiError(400, 'VALIDATION_ERROR', '제목은 50자 이하여야 합니다');
    }
  }

  if ('visitedAt' in body || req.method === 'POST') {
    assertString(body.visitedAt ?? '', '방문일');
    if (!isRealDate(body.visitedAt)) {
      throw new ApiError(400, 'VALIDATION_ERROR', '방문일 형식을 확인해 주세요');
    }
    if (body.visitedAt > todayKst()) {
      throw new ApiError(400, 'VALIDATION_ERROR', '방문일은 오늘 이후일 수 없습니다');
    }
  }

  if ('rating' in body || req.method === 'POST') {
    if (!Number.isInteger(body.rating) || body.rating < 1 || body.rating > 5) {
      throw new ApiError(400, 'VALIDATION_ERROR', '별점은 1~5 정수여야 합니다');
    }
  }

  if ('text' in body) {
    assertString(body.text, '여행 이야기');
    if (body.text.length > 3000) {
      throw new ApiError(400, 'VALIDATION_ERROR', '여행 이야기는 3,000자 이하여야 합니다');
    }
  }

  if ('images' in body || req.method === 'POST') {
    body.images = validateImages(body.images ?? []);
  }
  if ('restaurants' in body) {
    body.restaurants = validatePlaceLinks(body.restaurants, '맛집', 5);
  }
  if ('stays' in body) {
    body.stays = validatePlaceLinks(body.stays, '숙소', 3);
  }
  if ('expenses' in body) {
    body.expenses = validateExpenses(body.expenses);
  }
  if ('isPublic' in body || req.method === 'POST') {
    if (typeof body.isPublic !== 'boolean') {
      throw new ApiError(400, 'VALIDATION_ERROR', '공개 여부를 확인해 주세요');
    }
  }

  const hasPlaceIdKey = Object.prototype.hasOwnProperty.call(body, 'placeId');
  if (req.method === 'POST' || hasPlaceIdKey) {
    if (!hasPlaceIdKey || body.placeId == null) {
      assertString(body.placeName ?? '', '여행지 이름');
      assertString(body.region ?? '', '지역');
      const placeName = body.placeName.trim();
      if (placeName.length < 2 || placeName.length > 50) {
        throw new ApiError(400, 'VALIDATION_ERROR', '여행지 이름은 2~50자여야 합니다');
      }
      if (!isCode(REGIONS, body.region)) {
        throw new ApiError(400, 'VALIDATION_ERROR', '지역을 확인해 주세요');
      }
      body.placeId = null;
      body.placeName = placeName;
    } else {
      assertString(body.placeId, '여행지');
      if (body.placeId.length < 1 || body.placeId.length > 50) {
        throw new ApiError(400, 'VALIDATION_ERROR', '여행지 id를 확인해 주세요');
      }
      const place = await Place.findOne({ _id: body.placeId, isHidden: false });
      if (!place) {
        throw new ApiError(404, 'NOT_FOUND', '여행지를 찾을 수 없습니다');
      }
      body.placeName = place.name;
      body.region = place.region;
      req.resolvedPlace = place;
    }
  }

  req.body = body;
  next();
}

export function validateBlogLink(req, _res, next) {
  const { targetType, targetId, url, title } = req.body ?? {};
  assertString(targetType ?? '', '대상 유형');
  assertString(targetId ?? '', '대상');
  assertString(url ?? '', '주소');
  assertString(title ?? '', '제목');
  if (!isCode(LINK_TARGETS, targetType)) {
    throw new ApiError(400, 'VALIDATION_ERROR', '대상 유형을 확인해 주세요');
  }
  if (!url.startsWith('https://') || url.length > 500) {
    throw new ApiError(400, 'VALIDATION_ERROR', '주소는 https://로 시작하는 500자 이하여야 합니다');
  }
  const t = title.trim();
  if (t.length < 1 || t.length > 100) {
    throw new ApiError(400, 'VALIDATION_ERROR', '제목은 1~100자여야 합니다');
  }
  req.body.title = t;
  next();
}

/** 테스트용: 별점·이메일 객체·미래 날짜·남의 Cloudinary 거부 */
export function validateRatingValue(rating) {
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw new ApiError(400, 'VALIDATION_ERROR', '별점은 1~5 정수여야 합니다');
  }
}

export function validateEmailValue(email) {
  assertString(email, '이메일');
}

export function validateVisitedAtValue(visitedAt) {
  assertString(visitedAt, '방문일');
  if (!isRealDate(visitedAt) || visitedAt > todayKst()) {
    throw new ApiError(400, 'VALIDATION_ERROR', '방문일을 확인해 주세요');
  }
}

export function validateImageUrl(url) {
  assertString(url, '사진 주소');
  const cloud = process.env.CLOUDINARY_CLOUD_NAME;
  const prefix = `https://res.cloudinary.com/${cloud}/image/upload/`;
  if (!url.startsWith(prefix)) {
    throw new ApiError(400, 'VALIDATION_ERROR', '우리 Cloudinary 사진만 올릴 수 있습니다');
  }
}

export { isCode, STAY_TYPES, REGIONS };
