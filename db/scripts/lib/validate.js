// CSV 한 줄을 db/schema.md 규칙으로 검사하고 DB 문서 모양으로 바꾼다.
// 반환: { doc, errors }. errors가 하나라도 있으면 그 파일 전체를 DB에 쓰지 않는다.
// 빈 칸 규칙: 숫자·글자 칸은 null, 목록 칸(restaurantIds·stayIds)은 "바꾸지 않음"(doc에 넣지 않음).
import { AGE_GROUPS, COMPANIONS, PURPOSES, REGIONS, STAY_TYPES, isCode } from './codes.js';
import { splitList } from './csv.js';

const blank = (v) => v === undefined || v === null || String(v).trim() === '';
const text = (v) => (blank(v) ? null : String(v).trim());
export const isManualId = (id) => /^manual-/.test(id);
const ID_RE = /^(\d+|manual-[a-z_]+-\d{2})$/;

function checkId(row, errors) {
  const id = text(row.id);
  if (!id) errors.push('id: 비어 있음');
  else if (!ID_RE.test(id) || (isManualId(id) && !isCode(REGIONS, id.slice(7, -3))))
    errors.push(
      `id: TourAPI 숫자 id 또는 manual-<지역코드>-<두 자리 번호> 형식이어야 함 ("${id}")`,
    );
  return id;
}

function required(row, field, errors) {
  const v = text(row[field]);
  if (!v) errors.push(`${field}: 비어 있음`);
  return v;
}

function won(row, field, errors) {
  const v = row[field];
  if (blank(v)) return null;
  const s = String(v).trim();
  if (!/^\d+$/.test(s)) {
    errors.push(`${field}: 0 이상의 숫자(원)만 입력, 쉼표·"원" 금지 ("${s}")`);
    return null;
  }
  return Number(s);
}

function codeList(row, field, map, errors) {
  const list = splitList(row[field]);
  if (list.length === 0) errors.push(`${field}: 1개 이상 필요(여러 개는 | 로 구분)`);
  for (const c of list) if (!isCode(map, c)) errors.push(`${field}: "${c}"는 코드가 아님`);
  return list;
}

function priceRange(row, errors) {
  const priceMin = won(row, 'priceMin', errors);
  const priceMax = won(row, 'priceMax', errors);
  if (priceMin !== null && priceMax !== null && priceMin > priceMax) {
    errors.push(`priceMin(${priceMin})이 priceMax(${priceMax})보다 큼`);
  }
  return { priceMin, priceMax };
}

function date(row, field, errors) {
  const v = text(row[field]);
  if (!v) return null;
  const ok =
    /^\d{4}-\d{2}-\d{2}$/.test(v) && new Date(`${v}T00:00:00Z`).toISOString().startsWith(v);
  if (!ok) errors.push(`${field}: YYYY-MM-DD 형식의 실제 날짜여야 함 ("${v}")`);
  return ok ? v : null;
}

// 직접 입력 행은 TourAPI가 채워 줄 주소·좌표 등을 사람이 넣어야 한다
function manualFields(row, errors, { description = false } = {}) {
  const lat = Number(row.lat);
  const lng = Number(row.lng);
  if (!(lat >= 33 && lat <= 39))
    errors.push(`lat: 한국 위도(33~39) 숫자여야 함 ("${row.lat ?? ''}")`);
  if (!(lng >= 124 && lng <= 132))
    errors.push(`lng: 한국 경도(124~132) 숫자여야 함 ("${row.lng ?? ''}")`);
  const doc = {
    address: required(row, 'address', errors),
    lat,
    lng,
    tel: text(row.tel),
    image: text(row.image),
    source: 'manual',
  };
  if (description) doc.description = required(row, 'description', errors);
  return doc;
}

export function parsePlaceRow(row) {
  const errors = [];
  const id = checkId(row, errors);
  const region = required(row, 'region', errors);
  if (region && !isCode(REGIONS, region)) errors.push(`region: "${region}"는 코드가 아님`);
  if (id && isManualId(id) && region && !id.startsWith(`manual-${region}-`)) {
    errors.push(`id: 직접 입력 id는 manual-${region}-<번호>로 지역과 맞춰야 함`);
  }
  const summary = required(row, 'summary', errors);
  if (summary && summary.length > 60) errors.push(`summary: 60자 이내(지금 ${summary.length}자)`);
  const doc = {
    _id: id,
    name: required(row, 'name', errors),
    region,
    summary,
    ages: codeList(row, 'ages', AGE_GROUPS, errors),
    purposes: codeList(row, 'purposes', PURPOSES, errors),
    companions: codeList(row, 'companions', COMPANIONS, errors),
    fee: won(row, 'fee', errors),
    hours: text(row.hours),
    priceDate: date(row, 'priceDate', errors),
  };
  for (const field of ['restaurantIds', 'stayIds']) {
    const list = splitList(row[field]);
    if (list.length) doc[field] = list;
  }
  if (id && isManualId(id)) Object.assign(doc, manualFields(row, errors, { description: true }));
  return { doc, errors };
}

export function parseRestaurantRow(row) {
  const errors = [];
  const id = checkId(row, errors);
  const doc = {
    _id: id,
    name: required(row, 'name', errors),
    menu: text(row.menu),
    ...priceRange(row, errors),
  };
  if (id && isManualId(id)) Object.assign(doc, manualFields(row, errors));
  return { doc, errors };
}

export function parseStayRow(row) {
  const errors = [];
  const id = checkId(row, errors);
  const type = required(row, 'type', errors);
  if (type && !isCode(STAY_TYPES, type)) errors.push(`type: "${type}"는 숙소 유형 코드가 아님`);
  const doc = { _id: id, name: required(row, 'name', errors), type, ...priceRange(row, errors) };
  if (id && isManualId(id)) Object.assign(doc, manualFields(row, errors));
  return { doc, errors };
}

// 파일 전체 검사: 줄 번호(머리글 다음 줄이 2행)와 중복 id까지
export function parseRows(rows, parse, fileName) {
  const docs = [];
  const errors = [];
  const seen = new Set();
  rows.forEach((row, i) => {
    const line = i + 2;
    const r = parse(row);
    for (const e of r.errors) errors.push(`${fileName} ${line}행: ${e}`);
    if (r.doc._id && seen.has(r.doc._id))
      errors.push(`${fileName} ${line}행: id "${r.doc._id}"가 중복됨`);
    seen.add(r.doc._id);
    docs.push(r.doc);
  });
  return { docs, errors };
}
