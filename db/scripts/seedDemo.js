// 시연 계정·여행 앨범(공개 = 추천 글, 비공개, 직접 입력 여행지) 넣기 (db/AGENTS.md 9절, schema.md v5)
//   npm run seed [-- --dry-run]            → 개발 DB
//   npm run seed -- --prod                  → 시연 DB (MONGODB_URI를 seed_prod 계정 주소로 바꾼 뒤)
// 시연 계정(@demo.travel-guide.kr)과 그 앨범만 지우고 다시 만든다. 다른 사용자 데이터는 건드리지 않는다.
import bcrypt from 'bcryptjs';
import { getDb, isDryRun, run } from './lib/connect.js';
import { REGIONS } from './lib/codes.js';

const DEMO_DOMAIN = '@demo.travel-guide.kr';
const USERS = [
  { email: `demo1${DEMO_DOMAIN}`, nickname: '여행러버', ageGroup: '20s' },
  { email: `demo2${DEMO_DOMAIN}`, nickname: '주말여행', ageGroup: '40s' },
];
// 공개 앨범(추천 글). 여행지는 DB에서 순서대로 고른다
const STORIES = [
  {
    title: '해 질 무렵이 제일 예뻐요',
    rating: 5,
    text: '사진 찍기 정말 좋았어요. 해 질 무렵이 제일 예뻐요.',
  },
  {
    title: '부모님과 걷기 좋은 곳',
    rating: 4,
    text: '주차가 편하고 산책로가 잘 되어 있어 부모님과 가기 좋았습니다.',
  },
  {
    title: '맛집까지 하루 코스',
    rating: 5,
    text: '근처 맛집까지 같이 다녀오니 하루 코스로 딱이었어요.',
  },
  { title: '평일 오전 추천', rating: 3, text: '주말에는 사람이 많아요. 평일 오전을 추천합니다.' },
  { title: '볼거리가 많아요', rating: 4, text: '입장료 대비 볼거리가 많았어요. 다시 가고 싶어요.' },
];
const PRIVATE = {
  title: '',
  rating: 4,
  text: '다음에는 가족이랑 다시 오기. 주차는 북문 쪽이 편함.',
};
// 목록에 없는 여행지를 직접 적은 공개 앨범(추천 글 코너에만 보임)
const CUSTOM = {
  placeName: '동네 뒷산 둘레길',
  region: 'seoul',
  title: '퇴근길에 걷기 좋은 둘레길',
  rating: 4,
  text: '우리 목록에 없는 곳도 이렇게 소개할 수 있어요. 한 시간이면 한 바퀴를 돌 수 있습니다.',
};

// 지어낸 글 주소 대신 실제로 열리는 네이버 블로그 검색 주소
const blogSearch = (region, name) =>
  `https://search.naver.com/search.naver?where=blog&query=${encodeURIComponent(`${REGIONS[region] ?? ''} ${name}`.trim())}`;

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
      .find(
        { isHidden: { $ne: true } },
        { projection: { name: 1, region: 1, restaurantIds: 1, stayIds: 1 } },
      )
      .sort({ _id: 1 })
      .limit(STORIES.length + 1)
      .toArray();
    if (places.length < STORIES.length + 1)
      throw new Error(
        `여행지가 ${STORIES.length + 1}곳 이상 있어야 합니다. 먼저 npm run fetch -- details / npm run import 를 실행하세요.`,
      );
    const names = async (coll, ids, max) =>
      (
        await db
          .collection(coll)
          .find({ _id: { $in: (ids ?? []).slice(0, max) } }, { projection: { name: 1 } })
          .toArray()
      ).map((d) => d.name);

    console.log(
      `시연 계정 ${USERS.length}개, 공개 앨범 ${STORIES.length + 1}개(직접 입력 1개 포함), 비공개 앨범 1개 (${places.map((p) => p.name).join(', ')})`,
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

    const album = (p, story, i, isPublic) => ({
      userId: ids[i % ids.length],
      placeId: p._id,
      placeName: p.name,
      region: p.region,
      visitedAt: daysAgoKst(i + 3),
      images: [],
      isPublic,
      isHiddenByAdmin: false,
      createdAt: now,
      updatedAt: now,
      ...story,
    });
    const docs = [];
    for (const [i, story] of STORIES.entries()) {
      const p = places[i];
      const restaurants = (await names('restaurants', p.restaurantIds, 2)).map((name) => ({
        name,
        url: blogSearch(p.region, name),
      }));
      const stays = (await names('stays', p.stayIds, 1)).map((name) => ({
        name,
        url: blogSearch(p.region, name),
      }));
      docs.push({ ...album(p, story, i, true), restaurants, stays });
    }
    docs.push({ ...album(places[STORIES.length], PRIVATE, 0, false), restaurants: [], stays: [] });
    docs.push({
      ...album({ _id: null, name: '', region: 'seoul' }, CUSTOM, 1, true),
      restaurants: [{ name: '둘레길 입구 칼국수', url: null }],
      stays: [],
    });

    // 몇 번 다시 실행해도 시연 데이터가 중복되지 않도록 시연 계정 기록만 먼저 지운다
    await db.collection('records').deleteMany({ userId: { $in: ids } });
    await db.collection('records').insertMany(docs);
    console.log(`완료. 로그인: ${USERS.map((u) => u.email).join(', ')} / 비밀번호는 DEMO_PASSWORD`);
  } finally {
    await client.close();
  }
});
