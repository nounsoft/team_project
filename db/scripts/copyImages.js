// 여행지·맛집·숙소의 TourAPI 사진(tong.visitkorea.or.kr)을 우리 Cloudinary로 복사하고 DB 주소를 바꾼다(schema.md v7).
// 같은 사진은 같은 public_id라 다시 돌려도 늘지 않는다. fetch details·images를 다시 돌린 뒤에도 이 스크립트를 한 번 더 돌린다.
// 사용: npm run copy-images -- [--dry-run] [--prod] [--limit 10]
import { getDb, isDryRun, option, run } from './lib/connect.js';
import { cloudinaryConfig, isTourApiUrl, replaceUrls, uploadRemote } from './lib/cloudinary.js';

const COLLECTIONS = ['places', 'restaurants', 'stays'];
const PARALLEL = 4;

async function uploadAll(urls, config) {
  const map = new Map();
  const failed = [];
  let next = 0;
  async function worker() {
    while (next < urls.length) {
      const url = urls[next++];
      try {
        map.set(url, await uploadRemote(url, config));
      } catch {
        try {
          map.set(url, await uploadRemote(url, config)); // 일시 오류 대비 한 번 더
        } catch (e) {
          failed.push(`${url} (${e.message})`);
        }
      }
      if ((map.size + failed.length) % 100 === 0)
        console.log(`  … ${map.size + failed.length}/${urls.length}`);
    }
  }
  await Promise.all(Array.from({ length: PARALLEL }, worker));
  return { map, failed };
}

run(async () => {
  const config = cloudinaryConfig();
  const limit = Number(option('--limit', 0));
  if (!Number.isInteger(limit) || limit < 0) throw new Error('--limit은 0 이상의 정수로 적으세요.');
  const { client, db } = await getDb();
  try {
    const docsBy = {};
    const urls = new Set();
    for (const name of COLLECTIONS) {
      const docs = await db
        .collection(name)
        .find({}, { projection: { image: 1, images: 1 } })
        .toArray();
      docsBy[name] = docs;
      let n = 0;
      for (const d of docs)
        for (const u of [d.image, ...(d.images ?? [])])
          if (isTourApiUrl(u)) {
            urls.add(u); // http·https가 섞여도 같은 사진은 같은 public_id(overwrite=false)라 Cloudinary에는 하나만 생김
            n++;
          }
      console.log(`${name}: 문서 ${docs.length}개, TourAPI 사진 ${n}장`);
    }
    let todo = [...urls];
    if (limit > 0) todo = todo.slice(0, limit);
    console.log(`올릴 사진(중복 제외): ${todo.length}장 → Cloudinary ${config.cloudName}`);
    if (isDryRun) {
      console.log('--dry-run이라 올리지도, DB에 쓰지도 않았습니다.');
      return;
    }

    const { map, failed } = await uploadAll(todo, config);
    console.log(`올림 ${map.size}장, 실패 ${failed.length}장`);
    failed.slice(0, 20).forEach((f) => console.log(`  실패: ${f}`));

    const now = new Date();
    for (const name of COLLECTIONS) {
      const ops = [];
      for (const d of docsBy[name]) {
        const next = replaceUrls(d, map);
        if (next)
          ops.push({
            updateOne: { filter: { _id: d._id }, update: { $set: { ...next, updatedAt: now } } },
          });
      }
      if (ops.length) await db.collection(name).bulkWrite(ops);
      console.log(`${name}: ${ops.length}개 문서 주소 교체`);
    }
    if (failed.length)
      console.log('실패한 사진은 원래 주소로 남았습니다. 다시 실행하면 그것만 다시 올립니다.');
  } finally {
    await client.close();
  }
});
