// 한국관광공사 TourAPI 호출. 같은 요청은 data/cache/에 저장해 다시 쓴다(하루 호출 한도 절약).
// 서비스(KorService2)·오퍼레이션·REGION_LDONG은 2026-11-29 실제 호출로 확인함.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { DATA_DIR } from './csv.js';

const BASE_URL = 'https://apis.data.go.kr/B551011/KorService2';
// 관광지 집중률 방문자 추이 예측(schema.md v8 places.crowd). 공공데이터포털에서 따로 활용 신청해야 한다
export const CROWD_URL = 'https://apis.data.go.kr/B551011/TatsCnctrRateService';
export const CROWD_OPERATION = 'tatsCnctrRatedList';
export const OPERATION = {
  list: 'areaBasedList2', // 지역별 목록
  detail: 'detailCommon2', // 상세(소개글 등)
  nearby: 'locationBasedList2', // 좌표 주변 목록
  keyword: 'searchKeyword2', // 이름 검색
  images: 'detailImage2', // 추가 사진(imageYN=Y 일반, N 음식점 메뉴)
};

// detailImage2 응답 → images 필드(schema.md v4): 대표 사진과 중복 빼고 최대 10개, http는 https로
export function toImageUrls(items, mainImage, max = 10) {
  const https = (u) => u.replace(/^http:\/\//, 'https://');
  const main = mainImage ? https(mainImage) : null;
  const urls = items
    .map((x) => x.originimgurl)
    .filter(Boolean)
    .map(https);
  return [...new Set(urls)].filter((u) => u !== main).slice(0, max);
}

// 두 좌표 사이 직선거리(km, 하버사인)
export function distanceKm(a, b) {
  const rad = (x) => (x * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}
export const CONTENT_TYPE = { place: 12, stay: 32, restaurant: 39 };

// 우리 지역 코드 → TourAPI 법정동 시·도 코드(lDongRegnCd). 2026-11-29 실제 데이터로 확인:
// 세종은 시·군·구가 없어 5자리(36110), 전남광주는 통합 후 새 코드(12)
export const REGION_LDONG = {
  seoul: ['11'],
  busan: ['26'],
  daegu: ['27'],
  incheon: ['28'],
  daejeon: ['30'],
  ulsan: ['31'],
  sejong: ['36110'],
  gyeonggi: ['41'],
  gangwon: ['51'],
  chungbuk: ['43'],
  chungnam: ['44'],
  jeonbuk: ['52'],
  jeonnam_gwangju: ['12'],
  gyeongbuk: ['47'],
  gyeongnam: ['48'],
  jeju: ['50'],
};

const CACHE_DIR = join(DATA_DIR, 'cache');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export const stripHtml = (s) =>
  String(s ?? '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .trim();

// TourAPI tel 필드에 "<br>"로 여러 번호가 섞여 오는 경우가 있어 첫 번호만 쓴다
export const cleanTel = (tel) => stripHtml(tel).split('\n')[0].trim() || null;

// TourAPI 항목 → places·restaurants·stays 공통 필드 (db/schema.md 1절 변환 규칙)
export function toBase(item) {
  return {
    _id: String(item.contentid),
    name: stripHtml(item.title),
    address: [item.addr1, item.addr2].filter(Boolean).join(' ').trim(),
    lat: Number(item.mapy),
    lng: Number(item.mapx),
    image: item.firstimage || null,
    tel: cleanTel(item.tel),
    source: 'tourapi',
  };
}

export async function callTourApi(operation, params, { refresh = false, base = BASE_URL } = {}) {
  const key = process.env.TOURAPI_KEY;
  if (!key)
    throw new Error(
      'TOURAPI_KEY가 없습니다. 키가 나오기 전에는 스프레드시트 수작업 입력으로 진행하세요.',
    );

  // 캐시 파일 이름에는 키를 넣지 않는다
  const cacheName = `${operation}-${createHash('sha1').update(JSON.stringify(params)).digest('hex').slice(0, 12)}.json`;
  const cachePath = join(CACHE_DIR, cacheName);
  if (!refresh && existsSync(cachePath)) return JSON.parse(readFileSync(cachePath, 'utf8'));

  // 짧은 연속 호출로 인한 공공데이터포털 제한을 피하기 위해 0.2초 간격을 둔다
  await sleep(200);
  const query = new URLSearchParams({
    serviceKey: key,
    MobileOS: 'ETC',
    MobileApp: 'TravelGuide',
    _type: 'json',
    ...params,
  });
  const res = await fetch(`${base}/${operation}?${query}`);
  const body = await res.text();
  let json;
  try {
    json = JSON.parse(body);
  } catch {
    // 인증 실패는 보통 XML로 온다
    throw new Error(
      `TourAPI가 JSON이 아닌 응답을 줬습니다(인증키·활용 신청 승인·오퍼레이션 이름 확인): ${body.slice(0, 200)}`,
    );
  }
  // 활용 신청이 안 된 키는 HTTP 403 + OpenAPI_ServiceResponse로 온다(빈 결과로 넘기지 않는다)
  const denied = json.OpenAPI_ServiceResponse?.cmmMsgHeader;
  if (denied)
    throw new Error(
      `공공데이터포털 오류: ${denied.returnAuthMsg ?? denied.errMsg} (이 서비스의 활용 신청·승인을 확인하세요)`,
    );
  const header = json.response?.header;
  if (!res.ok && !header) throw new Error(`TourAPI HTTP ${res.status}: ${body.slice(0, 200)}`);
  if (header && header.resultCode !== '0000')
    throw new Error(`TourAPI 오류 ${header.resultCode}: ${header.resultMsg}`);
  const item = json.response?.body?.items?.item ?? [];
  const items = !item ? [] : Array.isArray(item) ? item : [item];

  mkdirSync(CACHE_DIR, { recursive: true });
  writeFileSync(cachePath, JSON.stringify(items));
  return items;
}

// 관광지 집중률 응답 → places.crowd(schema.md v8). 같은 시·군·구의 여러 관광지 중 이름이 맞는 것만,
// 날짜("YYYYMMDD" → "YYYY-MM-DD")별 rate(0~100), 날짜순. 응답 필드: baseYmd, tAtsNm, cnctrRate
export function toCrowd(items, placeName) {
  const norm = (s) => String(s ?? '').replace(/\s/g, '');
  const name = norm(placeName);
  if (!name) return [];
  // 이름이 정확히 같은 관광지가 있으면 그것만, 없을 때만 한쪽이 다른 쪽을 포함하는 이름
  const exact = items.filter((x) => norm(x.tAtsNm) === name);
  const mine = exact.length
    ? exact
    : items.filter((x) => {
        const t = norm(x.tAtsNm);
        return t && (t.includes(name) || name.includes(t));
      });
  const byDate = new Map();
  for (const x of mine) {
    const ymd = String(x.baseYmd ?? '');
    // 빈 값은 Number("")가 0이 되어 "여유"로 잘못 보이므로 뺀다
    if (x.cnctrRate == null || String(x.cnctrRate).trim() === '') continue;
    const rate = Number(x.cnctrRate);
    if (!/^\d{8}$/.test(ymd) || !Number.isFinite(rate)) continue;
    const date = `${ymd.slice(0, 4)}-${ymd.slice(4, 6)}-${ymd.slice(6, 8)}`;
    if (!byDate.has(date)) byDate.set(date, Math.max(0, Math.min(100, rate)));
  }
  return [...byDate]
    .map(([date, rate]) => ({ date, rate }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

// 상세(detailCommon2)의 법정동 코드 → 집중률 API의 areaCd(시·도 2자리)·signguCd(시·군·구 5자리).
// 세종은 시·군·구 없이 lDongRegnCd가 5자리(36110)라 그대로 쓴다(db/AGENTS.md 6절)
export function crowdArea(detail) {
  const regn = String(detail?.lDongRegnCd ?? '');
  const signgu = String(detail?.lDongSignguCd ?? '');
  if (/^\d{5}$/.test(regn)) return { areaCd: regn.slice(0, 2), signguCd: regn };
  if (/^\d{2}$/.test(regn) && /^\d{3}$/.test(signgu))
    return { areaCd: regn, signguCd: regn + signgu };
  return null;
}
