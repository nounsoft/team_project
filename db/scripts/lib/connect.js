// 모든 스크립트의 DB 접속과 실행 옵션. 대상 DB를 먼저 보여주고, 시연 DB(travel_prod)는 --prod 없이는 쓰지 않는다.
import { MongoClient } from 'mongodb';

const argv = process.argv.slice(2);
export const has = (flag) => argv.includes(flag);
export const option = (name, fallback) => {
  const i = argv.indexOf(name);
  return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : fallback;
};
export const command = argv.find((a) => !a.startsWith('--'));
export const isDryRun = has('--dry-run');

export function dbNameFromUri(uri) {
  return decodeURIComponent(new URL(uri).pathname.slice(1));
}

export function checkTarget(dbName, prod = has('--prod')) {
  if (!dbName) throw new Error('MONGODB_URI에 데이터베이스 이름(/travel_dev 등)이 없습니다.');
  if (dbName === 'travel_prod' && !prod) {
    throw new Error('대상이 시연 DB(travel_prod)입니다. 정말 쓰려면 명령 끝에 --prod를 붙이세요.');
  }
}

export async function getDb() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI가 없습니다. db/.env를 확인하세요(.env.example 참고).');
  const dbName = dbNameFromUri(uri);
  console.log(`대상 DB: ${dbName}${isDryRun ? '  (--dry-run: 확인만 하고 쓰지 않음)' : ''}`);
  checkTarget(dbName);
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 10000 });
  await client.connect();
  return { client, db: client.db(dbName), dbName };
}

// 스크립트 공통 실행기: 오류를 한국어 한 줄로 보여주고 종료 코드 1
export function run(main) {
  main().catch((e) => {
    console.error(`실패: ${e.message}`);
    process.exit(1);
  });
}
