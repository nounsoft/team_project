// TourAPI 수집 (db/AGENTS.md 7절)
//   npm run fetch -- candidates --region gangwon [--limit 30]   → data/candidates/<지역>.csv
//   npm run fetch -- details [--dry-run] [--prod] [--refresh]    → places.csv 기준으로 여행지·주변 맛집·숙소를 DB에 저장
//   npm run fetch -- images [--dry-run] [--prod] [--all]         → images가 빈 TourAPI 문서에 추가 사진 저장(--all: TourAPI 문서 전부)
import { join } from 'node:path';
import { REGIONS, isCode } from './lib/codes.js';
import { command, getDb, has, isDryRun, option, run } from './lib/connect.js';
import { COLUMNS, DATA_DIR, readCsv, writeCsv } from './lib/csv.js';
import {
  callTourApi,
  CONTENT_TYPE,
  CROWD_OPERATION,
  CROWD_URL,
  distanceKm,
  OPERATION,
  REGION_LDONG,
  stripHtml,
  toBase,
  toCrowd,
  toImageUrls,
} from './lib/tourapi.js';
import { isManualId, parsePlaceRow, parseRows } from './lib/validate.js';

const refresh = has('--refresh');
const all = has('--all');
const RADII_M = [3000, 10000];
const PICK = { restaurant: 3, stay: 2 };

// --keyword가 있으면 이름 검색, 없으면 사진 있는 곳 우선(arrange Q) 목록
async function candidates() {
  const region = option('--region');
  if (!isCode(REGIONS, region))
    throw new Error(`--region에 지역 코드를 주세요: ${Object.keys(REGIONS).join(', ')}`);
  const limit = Number(option('--limit', 30));
  const keyword = option('--keyword');
  const rows = [];
  for (const lDongRegnCd of REGION_LDONG[region]) {
    const params = { contentTypeId: CONTENT_TYPE.place, lDongRegnCd, numOfRows: limit, pageNo: 1 };
    const items = keyword
      ? await callTourApi(OPERATION.keyword, { ...params, keyword }, { refresh })
      : await callTourApi(OPERATION.list, { ...params, arrange: 'Q' }, { refresh });
    for (const item of items) {
      const b = toBase(item);
      rows.push({ id: b._id, name: b.name, address: b.address, hasImage: b.image ? 'Y' : 'N' });
    }
  }
  const path = join(DATA_DIR, 'candidates', `${region}${keyword ? `-${keyword}` : ''}.csv`);
  writeCsv(path, rows, ['id', 'name', 'address', 'hasImage']);
  console.log(`${REGIONS[region]} 후보 ${rows.length}곳 → ${path}`);
  console.log(
    '공유 스프레드시트 "places" 탭으로 옮겨 태그·한 줄 소개를 채운 뒤 places.csv로 내려받으세요.',
  );
}

// 좌표 검색(3km → 10km)으로 먼저 찾고, 부족하면 같은 시·군·구 목록에서 거리를 직접 계산해 채운다.
// 좌표 검색에 잘 안 잡히는 지역이 있다(예: 제주 숙소. 2026-11 실제 호출로 확인)
async function nearbyBases(place, item, type) {
  const found = new Map();
  for (const radius of RADII_M) {
    const items = await callTourApi(
      OPERATION.nearby,
      {
        mapX: place.lng,
        mapY: place.lat,
        radius,
        contentTypeId: CONTENT_TYPE[type],
        arrange: 'E',
        numOfRows: 10,
        pageNo: 1,
      },
      { refresh },
    );
    items.map(toBase).forEach((b) => found.size < PICK[type] && found.set(b._id, b));
    if (found.size >= PICK[type]) return [...found.values()];
  }
  const district = await callTourApi(
    OPERATION.list,
    {
      contentTypeId: CONTENT_TYPE[type],
      lDongRegnCd: item.lDongRegnCd,
      lDongSignguCd: item.lDongSignguCd,
      numOfRows: 200,
      pageNo: 1,
    },
    { refresh },
  );
  district
    .map(toBase)
    .filter((b) => b.lat && b.lng && !found.has(b._id))
    .sort((a, b) => distanceKm(place, a) - distanceKm(place, b))
    .slice(0, PICK[type] - found.size)
    .forEach((b) => found.set(b._id, b));
  return [...found.values()];
}

// 새로 고른 맛집·숙소를 가격 입력용 CSV 끝에 붙인다(이미 있는 id는 그대로)
function appendToCsv(name, bases, extra) {
  const path = join(DATA_DIR, `${name}.csv`);
  const rows = readCsv(path) ?? [];
  const known = new Set(rows.map((r) => r.id));
  for (const b of bases.values())
    if (!known.has(b._id)) rows.push({ id: b._id, name: b.name, ...extra });
  writeCsv(path, rows, COLUMNS[name]);
}

async function details() {
  const placesPath = join(DATA_DIR, 'places.csv');
  const rows = readCsv(placesPath);
  if (!rows?.length)
    throw new Error('data/places.csv가 없거나 비어 있습니다. 스프레드시트에서 내려받아 넣으세요.');
  const { docs, errors } = parseRows(rows, parsePlaceRow, 'places.csv');
  if (errors.length)
    throw new Error(
      `places.csv를 고친 뒤 다시 실행하세요(아무것도 쓰지 않음)\n  ${errors.join('\n  ')}`,
    );

  const { client, db } = await getDb();
  try {
    const now = new Date();
    const placeOps = [];
    const restaurants = new Map();
    const stays = new Map();
    for (const csvDoc of docs.filter((d) => !isManualId(d._id))) {
      const [item] = await callTourApi(OPERATION.detail, { contentId: csvDoc._id }, { refresh });
      if (!item) throw new Error(`TourAPI에서 id ${csvDoc._id}(${csvDoc.name})를 찾지 못했습니다.`);
      const { _id, ...base } = toBase(item);
      const existing = await db
        .collection('places')
        .findOne({ _id }, { projection: { restaurantIds: 1, stayIds: 1 } });
      // 이름·한 줄 소개·태그 등 사람이 넣은 값은 CSV가 이긴다
      const set = {
        ...base,
        description: stripHtml(item.overview) || csvDoc.summary,
        ...csvDoc,
        updatedAt: now,
      };
      delete set._id;
      for (const [field, type, bucket, coll] of [
        ['restaurantIds', 'restaurant', restaurants, 'restaurants'],
        ['stayIds', 'stay', stays, 'stays'],
      ]) {
        // CSV에 직접 적은 id 중 DB에 없는 것은 TourAPI 상세로 받아 넣는다
        for (const id of set[field] ?? []) {
          if (
            isManualId(id) ||
            bucket.has(id) ||
            (await db.collection(coll).countDocuments({ _id: id }))
          )
            continue;
          const [x] = await callTourApi(OPERATION.detail, { contentId: id }, { refresh });
          if (!x)
            throw new Error(`TourAPI에서 ${field} id ${id}를 찾지 못했습니다(${csvDoc.name}).`);
          bucket.set(id, toBase(x));
        }
        if (set[field] || existing?.[field]?.length) continue;
        const near = await nearbyBases(base, item, type);
        near.forEach((b) => bucket.set(b._id, b));
        set[field] = near.map((b) => b._id);
      }
      placeOps.push({
        updateOne: {
          filter: { _id },
          update: { $set: set, $setOnInsert: { createdAt: now, images: [], isHidden: false } },
          upsert: true,
        },
      });
    }

    const upsertBases = (bases, onInsert) =>
      [...bases.values()].map(({ _id, ...b }) => ({
        updateOne: {
          filter: { _id },
          update: { $set: { ...b, updatedAt: now }, $setOnInsert: { createdAt: now, ...onInsert } },
          upsert: true,
        },
      }));
    const fresh = { images: [], isHidden: false }; // schema.md v4 기본값(사진은 images 명령으로)
    const restaurantOps = upsertBases(restaurants, {
      menu: null,
      priceMin: null,
      priceMax: null,
      ...fresh,
    });
    const stayOps = upsertBases(stays, { type: 'etc', priceMin: null, priceMax: null, ...fresh });

    console.log(
      `여행지 ${placeOps.length}곳, 새 맛집 ${restaurantOps.length}곳, 새 숙소 ${stayOps.length}곳`,
    );
    if (isDryRun)
      return console.log(
        '--dry-run이라 여기서 멈춥니다. 확인했으면 --dry-run 없이 다시 실행하세요.',
      );

    if (restaurantOps.length) await db.collection('restaurants').bulkWrite(restaurantOps);
    if (stayOps.length) await db.collection('stays').bulkWrite(stayOps);
    if (placeOps.length) await db.collection('places').bulkWrite(placeOps);
    appendToCsv('restaurants', restaurants, { menu: '', priceMin: '', priceMax: '' });
    appendToCsv('stays', stays, { type: 'etc', priceMin: '', priceMax: '' });
    console.log(
      '저장 완료. data/restaurants.csv·stays.csv에 메뉴·가격·유형을 채운 뒤 npm run import 하세요.',
    );
    if (docs.some((d) => isManualId(d._id)))
      console.log('직접 입력(manual-*) 여행지는 npm run import로 넣습니다.');
  } finally {
    await client.close();
  }
}

// 추가 사진(schema.md v4 images). 호출이 약 1,000번이라 하루 한도에 걸리면 받은 데까지 저장하고 멈춘다.
// 다시 실행하면 cache 덕분에 남은 곳만 새로 호출한다.
async function images() {
  const { client, db } = await getDb();
  try {
    const now = new Date();
    for (const [name, kinds] of [
      ['places', ['Y']],
      ['restaurants', ['N', 'Y']], // 맛집은 메뉴(음식) 사진을 앞에
      ['stays', ['Y']],
    ]) {
      const coll = db.collection(name);
      // 직접 입력(manual) 문서와 이미 사진이 있는 문서는 건드리지 않는다(관리자가 고친 사진 보호). --all이면 TourAPI 문서 전부
      const filter = { source: 'tourapi', ...(all ? {} : { 'images.0': { $exists: false } }) };
      const docs = await coll.find(filter, { projection: { image: 1 } }).toArray();
      const ops = [];
      let photos = 0;
      try {
        for (const d of docs) {
          const items = [];
          for (const imageYN of kinds)
            items.push(
              ...(await callTourApi(
                OPERATION.images,
                { contentId: d._id, imageYN, numOfRows: 30, pageNo: 1 },
                { refresh },
              )),
            );
          const urls = toImageUrls(items, d.image);
          photos += urls.length;
          ops.push({
            updateOne: {
              filter: { _id: d._id },
              update: { $set: { images: urls, updatedAt: now } },
            },
          });
        }
      } finally {
        console.log(`${name}: ${ops.length}/${docs.length}곳, 추가 사진 ${photos}장`);
        if (!isDryRun && ops.length) await coll.bulkWrite(ops);
      }
      // v4 전에 만든 문서에는 isHidden이 없다(스크립트는 이미 있는 값은 바꾸지 않음)
      if (!isDryRun)
        await coll.updateMany({ isHidden: { $exists: false } }, { $set: { isHidden: false } });
    }
    if (isDryRun) console.log('--dry-run이라 DB에는 쓰지 않았습니다(받은 응답은 cache에 저장됨).');
  } finally {
    await client.close();
  }
}

// 혼잡도 예측(schema.md v8 places.crowd). 상세(detailCommon2)는 cache에 있는 법정동 코드를 쓰고, 집중률은 매일 바뀌므로 늘 새로 부른다.
// 활용 신청 전이면 첫 호출에서 오류로 멈춘다(아무것도 쓰지 않음)
async function crowd() {
  const { client, db } = await getDb();
  try {
    const coll = db.collection('places');
    const places = await coll.find({ source: 'tourapi' }, { projection: { name: 1 } }).toArray();
    const ops = [];
    let found = 0;
    const missing = [];
    for (const p of places) {
      const [d] = await callTourApi(OPERATION.detail, { contentId: p._id });
      if (!d?.lDongRegnCd || !d?.lDongSignguCd) {
        missing.push(`${p.name}(법정동 코드 없음)`);
        continue;
      }
      const items = await callTourApi(
        CROWD_OPERATION,
        {
          areaCd: d.lDongRegnCd,
          signguCd: `${d.lDongRegnCd}${d.lDongSignguCd}`,
          tAtsNm: p.name,
          numOfRows: 100,
          pageNo: 1,
        },
        { refresh: true, base: CROWD_URL },
      );
      const rows = toCrowd(items, p.name);
      if (rows.length) found++;
      else missing.push(p.name);
      ops.push({
        updateOne: {
          filter: { _id: p._id },
          update: { $set: { crowd: rows, updatedAt: new Date() } },
        },
      });
    }
    console.log(`places: ${places.length}곳 중 혼잡도 있음 ${found}곳`);
    if (missing.length)
      console.log(`  없음: ${missing.slice(0, 30).join(', ')}${missing.length > 30 ? ' …' : ''}`);
    if (isDryRun) console.log('--dry-run이라 DB에는 쓰지 않았습니다.');
    else if (ops.length) await coll.bulkWrite(ops);
  } finally {
    await client.close();
  }
}

run(async () => {
  if (command === 'candidates') return candidates();
  if (command === 'crowd') return crowd();
  if (command === 'details') return details();
  if (command === 'images') return images();
  console.log('사용법: npm run fetch -- candidates --region <지역코드> [--limit 30]');
  console.log('        npm run fetch -- details [--dry-run] [--prod] [--refresh]');
  console.log('        npm run fetch -- images [--dry-run] [--prod] [--all]');
  console.log(
    '        npm run fetch -- crowd [--dry-run] [--prod]   (혼잡도 예측, 매일 다시 돌림)',
  );
});
