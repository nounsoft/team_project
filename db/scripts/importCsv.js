// 태그·가격 CSV → DB (db/AGENTS.md 8절)
//   npm run import [-- --dry-run] [--prod]
// 한 행이라도 틀리면 아무것도 쓰지 않고, 틀린 줄 번호와 이유를 전부 보여준다.
import { join } from 'node:path';
import { getDb, isDryRun, run } from './lib/connect.js';
import { DATA_DIR, readCsv } from './lib/csv.js';
import {
  isManualId,
  parsePlaceRow,
  parseRestaurantRow,
  parseRows,
  parseStayRow,
} from './lib/validate.js';

const FILES = [
  { name: 'places', parse: parsePlaceRow },
  { name: 'restaurants', parse: parseRestaurantRow },
  { name: 'stays', parse: parseStayRow },
];

run(async () => {
  const parsed = {};
  const errors = [];
  for (const { name, parse } of FILES) {
    const rows = readCsv(join(DATA_DIR, `${name}.csv`));
    if (!rows) continue;
    const r = parseRows(rows, parse, `${name}.csv`);
    parsed[name] = r.docs;
    errors.push(...r.errors);
  }
  if (!Object.keys(parsed).length)
    throw new Error('data/에 places.csv·restaurants.csv·stays.csv가 하나도 없습니다.');

  const { client, db } = await getDb();
  try {
    // DB에 이미 있는 id (TourAPI 데이터는 fetch details로 먼저 들어와 있어야 함)
    const inDb = {};
    for (const name of ['places', 'restaurants', 'stays']) {
      inDb[name] = new Set(await db.collection(name).distinct('_id'));
    }
    for (const [name, docs] of Object.entries(parsed)) {
      for (const d of docs) {
        if (d._id && !isManualId(d._id) && !inDb[name].has(d._id)) {
          errors.push(
            `${name}.csv: id "${d._id}"가 DB에 없음. 먼저 npm run fetch -- details 를 실행하거나 manual- id로 직접 입력`,
          );
        }
      }
    }
    const known = (name) => new Set([...inDb[name], ...(parsed[name] ?? []).map((d) => d._id)]);
    const knownRestaurants = known('restaurants');
    const knownStays = known('stays');
    for (const p of parsed.places ?? []) {
      for (const id of p.restaurantIds ?? [])
        if (!knownRestaurants.has(id))
          errors.push(`places.csv: ${p._id}의 restaurantIds "${id}"가 맛집에 없음`);
      for (const id of p.stayIds ?? [])
        if (!knownStays.has(id))
          errors.push(`places.csv: ${p._id}의 stayIds "${id}"가 숙소에 없음`);
    }
    if (errors.length)
      throw new Error(
        `CSV를 고친 뒤 다시 실행하세요(아무것도 쓰지 않음)\n  ${errors.join('\n  ')}`,
      );

    const now = new Date();
    // 기존 문서는 CSV에 적힌 필드만 덮어쓰고, 새 문서(manual-*)에만 기본값을 채운다
    const ops = (docs, onInsertDefaults) =>
      docs.map(({ _id, ...set }) => {
        const onInsert = { createdAt: now };
        // 같은 키를 $set과 $setOnInsert에 동시에 넣으면 MongoDB 오류가 나므로 제외한다
        for (const [k, v] of Object.entries(onInsertDefaults)) if (!(k in set)) onInsert[k] = v;
        return {
          updateOne: {
            filter: { _id },
            update: { $set: { ...set, updatedAt: now }, $setOnInsert: onInsert },
            upsert: true,
          },
        };
      });
    const fresh = { images: [], isHidden: false }; // schema.md v4 기본값(새 문서만)
    const plan = {
      restaurants: ops(parsed.restaurants ?? [], { image: null, tel: null, ...fresh }),
      stays: ops(parsed.stays ?? [], { image: null, tel: null, ...fresh }),
      places: ops(parsed.places ?? [], { restaurantIds: [], stayIds: [], ...fresh }),
    };
    for (const [name, list] of Object.entries(plan)) {
      const created = (parsed[name] ?? []).filter((d) => !inDb[name].has(d._id)).length;
      console.log(
        `${name}: ${list.length}건 (새로 만듦 ${created}, 바꿈 ${list.length - created})`,
      );
    }
    if (isDryRun)
      return console.log(
        '--dry-run이라 여기서 멈춥니다. 확인했으면 --dry-run 없이 다시 실행하세요.',
      );

    // 맛집·숙소를 먼저 넣어야 여행지가 가리키는 id가 항상 존재한다
    for (const name of ['restaurants', 'stays', 'places']) {
      if (plan[name].length) await db.collection(name).bulkWrite(plan[name]);
    }
    console.log('반영 완료.');
  } finally {
    await client.close();
  }
});
