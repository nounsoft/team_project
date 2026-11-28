// 시연 계정·기록·공개 후기 넣기 (db/AGENTS.md 9절)
//   npm run seed [-- --dry-run]            → 개발 DB
//   npm run seed -- --prod                  → 시연 DB (MONGODB_URI를 seed_prod 계정 주소로 바꾼 뒤)
// 시연 계정(@demo.travel-guide.kr)과 그 기록만 지우고 다시 만든다. 다른 사용자 데이터는 건드리지 않는다.
import bcrypt from 'bcryptjs';
import { getDb, isDryRun, run } from './lib/connect.js';

const DEMO_DOMAIN = '@demo.travel-guide.kr';
const USERS = [
  { email: `demo1${DEMO_DOMAIN}`, nickname: '여행러버', ageGroup: '20s' },
  { email: `demo2${DEMO_DOMAIN}`, nickname: '주말여행', ageGroup: '40s' },
];
const REVIEWS = [
  { rating: 5, text: '사진 찍기 정말 좋았어요. 해 질 무렵이 제일 예뻐요.' },
  { rating: 4, text: '주차가 편하고 산책로가 잘 되어 있어 부모님과 가기 좋았습니다.' },
  { rating: 5, text: '근처 맛집까지 같이 다녀오니 하루 코스로 딱이었어요.' },
  { rating: 3, text: '주말에는 사람이 많아요. 평일 오전을 추천합니다.' },
  { rating: 4, text: '입장료 대비 볼거리가 많았어요. 다시 가고 싶어요.' },
  { rating: 5, text: '조용히 쉬기 좋은 곳이에요. 힐링 그 자체.' },
];

// 한국 날짜 기준 n일 전 자정(UTC로 저장, 화면에는 YYYY-MM-DD로 보임)
const daysAgoKst = (n) => {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(new Date());
  const d = new Date(`${today}T00:00:00.000Z`);
  d.setUTCDate(d.getUTCDate() - n);
  return d;
};

run(async () => {
  const password = process.env.DEMO_PASSWORD;
  if (!password || password.length < 12)
    throw new Error('DEMO_PASSWORD(12자 이상)를 db/.env에 넣으세요.');

  const { client, db } = await getDb();
  try {
    const places = await db
      .collection('places')
      .find({}, { projection: { name: 1 } })
      .sort({ _id: 1 })
      .limit(REVIEWS.length)
      .toArray();
    if (places.length < 2)
      throw new Error(
        '여행지가 2곳 이상 있어야 합니다. 먼저 npm run fetch -- details / npm run import 를 실행하세요.',
      );
    console.log(
      `시연 계정 ${USERS.length}개, 공개 후기 ${places.length}개 (${places.map((p) => p.name).join(', ')})`,
    );
    if (isDryRun) return console.log('--dry-run이라 여기서 멈춥니다.');

    const now = new Date();
    const passwordHash = await bcrypt.hash(password, 10); // 백엔드와 같은 bcryptjs·cost 10
    const ids = [];
    for (const u of USERS) {
      const r = await db.collection('users').findOneAndUpdate(
        { email: u.email },
        {
          $set: { ...u, passwordHash, agreedAt: now, updatedAt: now },
          $setOnInsert: { createdAt: now },
        },
        { upsert: true, returnDocument: 'after', projection: { _id: 1 } },
      );
      ids.push(r._id);
    }
    await db.collection('records').deleteMany({ userId: { $in: ids } });
    await db.collection('records').insertMany(
      places.map((p, i) => ({
        userId: ids[i % ids.length],
        placeId: p._id,
        visitedAt: daysAgoKst(i + 3),
        ...REVIEWS[i],
        images: [],
        isPublic: true,
        createdAt: now,
        updatedAt: now,
      })),
    );
    console.log(`완료. 로그인: ${USERS.map((u) => u.email).join(', ')} / 비밀번호는 DEMO_PASSWORD`);
  } finally {
    await client.close();
  }
});
