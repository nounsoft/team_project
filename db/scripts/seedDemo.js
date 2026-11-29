// 시연 계정·기록·공개 후기·소개 글·블로그 링크(검토 대기) 넣기 (db/AGENTS.md 9절)
//   npm run seed [-- --dry-run]            → 개발 DB
//   npm run seed -- --prod                  → 시연 DB (MONGODB_URI를 seed_prod 계정 주소로 바꾼 뒤)
// 시연 계정(@demo.travel-guide.kr)과 그 기록·소개 글·블로그 링크만 지우고 다시 만든다. 다른 사용자 데이터는 건드리지 않는다.
import bcrypt from 'bcryptjs';
import { getDb, isDryRun, run } from './lib/connect.js';
import { REGIONS } from './lib/codes.js';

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

const POSTS = [
  {
    title: '가족과 다녀온 하루 코스',
    text: '아이들과 천천히 걸으며 구경하기 좋았어요. 근처에서 점심 먹고 오후에 한 바퀴 더 돌았습니다.',
  },
  {
    title: '사진 명소로 추천해요',
    text: '해 질 무렵에 가면 사진이 정말 잘 나와요. 주말보다 평일이 한적합니다.',
  },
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
      .find({ isHidden: { $ne: true } }, { projection: { name: 1, region: 1, restaurantIds: 1 } })
      .sort({ _id: 1 })
      .limit(REVIEWS.length)
      .toArray();
    if (places.length < 2)
      throw new Error(
        '여행지가 2곳 이상 있어야 합니다. 먼저 npm run fetch -- details / npm run import 를 실행하세요.',
      );
    console.log(
      `시연 계정 ${USERS.length}개, 공개 후기 ${places.length}개, 소개 글 ${POSTS.length}개, 블로그 링크(검토 대기) 최대 2개 (${places.map((p) => p.name).join(', ')})`,
    );
    if (isDryRun) return console.log('--dry-run이라 여기서 멈춥니다.');

    const now = new Date();
    const passwordHash = await bcrypt.hash(password, 10); // 백엔드와 같은 bcryptjs·cost 10
    const ids = [];
    for (const u of USERS) {
      const r = await db.collection('users').findOneAndUpdate(
        { email: u.email },
        {
          $set: { ...u, passwordHash, agreedAt: now, isBlocked: false, updatedAt: now },
          $setOnInsert: { role: 'user', createdAt: now }, // 시연 계정을 관리자로 바꿨으면 유지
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
        isHiddenByAdmin: false,
        createdAt: now,
        updatedAt: now,
      })),
    );
    await db.collection('posts').deleteMany({ userId: { $in: ids } });
    await db.collection('posts').insertMany(
      POSTS.map((post, i) => ({
        userId: ids[i % ids.length],
        ...post,
        placeName: places[i].name,
        region: places[i].region,
        placeId: places[i]._id,
        images: [],
        isHidden: false,
        createdAt: now,
        updatedAt: now,
      })),
    );

    // 관리자 승인 화면 시연용. 지어낸 글 주소 대신 실제로 열리는 네이버 블로그 검색 주소를 쓴다
    const restaurantIds = places.flatMap((p) => p.restaurantIds ?? []).slice(0, 2);
    const restaurants = await db
      .collection('restaurants')
      .find({ _id: { $in: restaurantIds } }, { projection: { name: 1 } })
      .toArray();
    await db.collection('blogLinks').deleteMany({ userId: { $in: ids } });
    if (restaurants.length)
      await db.collection('blogLinks').insertMany(
        restaurants.map((r, i) => {
          const region =
            REGIONS[places.find((p) => p.restaurantIds?.includes(r._id))?.region] ?? '';
          return {
            targetType: 'restaurant',
            targetId: r._id,
            url: `https://search.naver.com/search.naver?where=blog&query=${encodeURIComponent(`${region} ${r.name}`.trim())}`,
            title: `${r.name} 블로그 후기 모음`,
            userId: ids[i % ids.length],
            status: 'pending',
            reviewedAt: null,
            createdAt: now,
            updatedAt: now,
          };
        }),
      );
    console.log(`완료. 로그인: ${USERS.map((u) => u.email).join(', ')} / 비밀번호는 DEMO_PASSWORD`);
  } finally {
    await client.close();
  }
});
