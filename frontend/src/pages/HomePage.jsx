import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { getRecommendations } from '../api/places.js';
import { getStories } from '../api/records.js';
import ConditionForm from '../components/ConditionForm.jsx';
import Loading from '../components/Loading.jsx';
import PlaceCard from '../components/PlaceCard.jsx';
import ReviewList from '../components/ReviewList.jsx';
import { PURPOSES, REGIONS } from '../constants/codes.js';
import { useApi } from '../hooks/useApi.js';
import { useAuth } from '../hooks/useAuth.js';
import { useTitle } from '../hooks/useTitle.js';

// 목적별 한 줄 설명은 db/schema.md "purpose" 태그 기준에서 가져왔다
const PURPOSE_HINTS = {
  healing: '자연 속 조용한 산책',
  food: '지역 대표 음식·시장·먹거리 골목',
  activity: '체험·레포츠로 신나게',
  culture: '유적·박물관·전통 마을',
  photo: '경치·포토존·카페 거리',
};

const STEPS = [
  ['조건 고르기', '연령대·여행 목적·동행을 고르면 끝.'],
  ['맞춤 여행지 확인', '근처 맛집·숙소와 1인 예상 비용까지 한 화면에.'],
  ['앨범으로 남기기', '다녀온 곳은 앨범으로 남기고, 다음 추천에서는 빠져요.'],
];

function Section({ title, more, children }) {
  return (
    <section className="space-y-4">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-xl font-bold md:text-2xl">{title}</h2>
        {more}
      </div>
      {children}
    </section>
  );
}

// 첫 화면 배경 사진(우리 여행지의 TourAPI 대표 사진). 모두 공공누리 제1유형(cpyrhtDivCd Type1, db/data/cache의
// detailCommon2 응답으로 확인)이라 출처만 밝히면 자르고 어둡게 덮어도 된다. 다른 화면의 TourAPI 사진은 바꾸지 않는다
const HERO_PHOTOS = [
  {
    name: '제주 협재해수욕장',
    src: 'https://tong.visitkorea.or.kr/cms/resource/63/4107963_image2_1.JPG',
  },
  {
    name: '성산일출봉',
    src: 'https://tong.visitkorea.or.kr/cms/resource_photo/26/3052926_image2_1.jpg',
  },
  {
    name: '경주 동궁과 월지',
    src: 'https://tong.visitkorea.or.kr/cms/resource_photo/88/3020488_image2_1.JPG',
  },
  { name: '순천만습지', src: 'https://tong.visitkorea.or.kr/cms/resource/14/4088614_image2_1.jpg' },
  {
    name: '담양 메타세쿼이아길',
    src: 'https://tong.visitkorea.or.kr/cms/resource/45/4105445_image2_1.jpg',
  },
  { name: '대한다원', src: 'https://tong.visitkorea.or.kr/cms/resource/20/4061220_image2_1.jpg' },
  { name: '우도', src: 'https://tong.visitkorea.or.kr/cms/resource/71/3554771_image2_1.jpg' },
];
const SLIDE_MS = 5000;
const SWIPE_PX = 50;

const POINTS = [
  '전국 16개 시·도 여행지',
  '근처 맛집·숙소와 1인 예상 비용',
  '다녀온 곳은 다음 추천에서 빠져요',
];

// 사진에는 제목만 얹고, 조건 고르기 카드는 사진을 가리지 않게 사진 바로 아래에 둔다(12/5).
// 사진은 5초마다 넘어가고, 밀거나(손가락·마우스) 아래 점을 눌러 넘길 수 있다. 글은 그대로 둔다
function Hero() {
  const [index, setIndex] = useState(0);
  const startX = useRef(null);
  const count = HERO_PHOTOS.length;
  const go = (step) => setIndex((i) => (i + step + count) % count);

  // index가 바뀔 때마다(손으로 넘겨도) 5초를 새로 센다. 움직임 줄이기 설정이면 자동으로 넘기지 않는다
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const timer = setTimeout(() => setIndex((i) => (i + 1) % count), SLIDE_MS);
    return () => clearTimeout(timer);
  }, [index, count]);

  const onPointerUp = (e) => {
    if (startX.current === null) return;
    const dx = e.clientX - startX.current;
    startX.current = null;
    if (Math.abs(dx) >= SWIPE_PX) go(dx < 0 ? 1 : -1);
  };

  return (
    <div className="space-y-8">
      <section
        aria-roledescription="슬라이드"
        aria-label="여행지 사진"
        onPointerDown={(e) => {
          // 왼쪽 버튼(손가락)으로 누른 것만 넘김으로 센다
          startX.current = e.button === 0 ? e.clientX : null;
        }}
        onPointerUp={onPointerUp}
        onPointerCancel={() => {
          startX.current = null;
        }}
        onPointerLeave={() => {
          startX.current = null;
        }}
        className="relative mx-[calc(50%-50vw)] -mt-6 flex min-h-72 touch-pan-y items-center overflow-hidden bg-slate-800 select-none md:min-h-[30rem]"
      >
        {HERO_PHOTOS.map((photo, i) => (
          <img
            key={photo.src}
            src={photo.src}
            alt=""
            draggable={false}
            className={`absolute inset-0 size-full object-cover object-[50%_60%] transition-opacity duration-700 motion-reduce:transition-none ${i === index ? 'opacity-100' : 'opacity-0'}`}
          />
        ))}
        {/* 사진 밝기와 상관없이 흰 글자가 읽히도록 왼쪽(폰은 위쪽)을 더 어둡게 덮는다 */}
        <div className="absolute inset-0 bg-linear-to-b from-slate-900/70 to-slate-900/25 md:bg-linear-to-r md:from-slate-900/65 md:via-slate-900/25 md:to-transparent" />
        <p className="absolute right-3 bottom-2 text-xs text-white/80">
          사진: 한국관광공사 · {HERO_PHOTOS[index].name}
        </p>
        <div className="relative mx-auto w-full max-w-5xl px-4 pt-8 pb-20 text-white md:py-16">
          <h1 className="mb-3 text-3xl leading-tight font-bold md:text-5xl">
            가본 곳은 빼고,
            <br />
            나에게 맞는 다음 여행지
          </h1>
          <p className="text-slate-200 md:text-lg">
            세 번만 고르면 여행지·맛집·숙소·예상 비용까지 한 번에.
          </p>
          <ul className="mt-6 hidden space-y-2 text-slate-200 md:block">
            {POINTS.map((point) => (
              <li key={point}>
                <span aria-hidden="true" className="mr-2 font-bold text-accent">
                  ✓
                </span>
                {point}
              </li>
            ))}
          </ul>
        </div>
        <div className="absolute bottom-6 left-1/2 flex -translate-x-1/2">
          {HERO_PHOTOS.map((photo, i) => (
            <button
              key={photo.src}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`${photo.name} 사진 보기`}
              aria-current={i === index}
              className="flex size-11 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-white"
            >
              <span
                className={`block size-2.5 rounded-full ${i === index ? 'bg-white' : 'bg-white/45'}`}
              />
            </button>
          ))}
        </div>
      </section>
      <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-lg md:p-6">
        <h2 className="mb-5 text-xl font-bold">
          어떤 여행을 떠나볼까요? <span aria-hidden="true">✈️</span>
        </h2>
        <ConditionForm />
      </section>
    </div>
  );
}

// 메인 화면의 목록은 보조 정보라, 서버 오류면 오류 문구 대신 섹션을 숨긴다
export default function HomePage() {
  const { user } = useAuth();
  useTitle('');
  const age = user?.ageGroup ?? '20s';
  const places = useApi(() => getRecommendations({ age, purpose: 'photo' }), [age]);
  const stories = useApi(() => getStories({ page: 1 }), []);
  const placeItems = places.data?.items.slice(0, 4) ?? [];
  const storyItems = stories.data?.items.slice(0, 4) ?? [];

  return (
    <div className="space-y-12">
      <Hero />

      <Section title="어떤 여행을 원하세요?">
        <ul className="grid grid-cols-2 gap-3 md:grid-cols-5">
          {Object.entries(PURPOSES).map(([code, label]) => (
            <li key={code} className="last:col-span-2 md:last:col-span-1">
              <Link
                to={`/conditions?purpose=${code}`}
                className="flex h-full min-h-20 flex-col justify-center gap-1 rounded-xl bg-primary/5 px-4 py-3 hover:bg-primary/10"
              >
                <span className="font-bold text-primary">{label}</span>
                <span className="text-sm text-gray-600">{PURPOSE_HINTS[code]}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Section>

      <Section
        title="지역으로 둘러보기"
        more={<span className="text-sm text-gray-500">지역별 추천 글</span>}
      >
        <ul className="grid grid-cols-4 gap-2 md:grid-cols-8">
          {Object.entries(REGIONS).map(([code, label]) => (
            <li key={code}>
              <Link
                to={`/stories?region=${code}`}
                className="flex min-h-12 items-center justify-center rounded-xl border border-gray-200 bg-white text-sm font-semibold hover:border-primary hover:text-primary md:text-base"
              >
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </Section>

      {(places.loading || placeItems.length > 0) && (
        <Section
          title="사진 찍기 좋은 여행지"
          more={
            <Link
              to={`/results?age=${age}&purpose=photo`}
              className="inline-flex min-h-11 items-center px-2 text-sm text-primary hover:underline"
            >
              더 보기
            </Link>
          }
        >
          {places.loading ? (
            <Loading />
          ) : (
            <ul className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
              {placeItems.map((p) => (
                <li key={p.id}>
                  <PlaceCard place={p} />
                </li>
              ))}
            </ul>
          )}
        </Section>
      )}

      <Section title="이렇게 추천해요">
        <ol className="grid gap-3 md:grid-cols-3 md:gap-4">
          {STEPS.map(([title, text], i) => (
            <li
              key={title}
              className="flex gap-4 rounded-xl bg-gray-50 p-4 md:flex-col md:gap-2 md:p-5"
            >
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent font-bold text-gray-900">
                {i + 1}
              </span>
              <span className="space-y-1">
                <strong className="block">{title}</strong>
                <span className="block text-sm text-gray-600">{text}</span>
              </span>
            </li>
          ))}
        </ol>
      </Section>

      {(stories.loading || storyItems.length > 0) && (
        <Section
          title="다녀온 사람들의 추천 글"
          more={
            <Link
              to="/stories"
              className="inline-flex min-h-11 items-center px-2 text-sm text-primary hover:underline"
            >
              더 보기
            </Link>
          }
        >
          {stories.loading ? <Loading /> : <ReviewList reviews={storyItems} />}
        </Section>
      )}

      <section className="flex flex-col items-start justify-between gap-4 rounded-2xl bg-primary/5 p-6 md:flex-row md:items-center md:p-8">
        <div className="space-y-1">
          <h2 className="text-xl font-bold">다녀온 곳을 앨범으로 남겨 보세요</h2>
          <p className="text-sm text-gray-600">
            사진·이야기·주변 맛집을 기록하고, 공개하면 다른 사람의 추천 글이 돼요.
          </p>
        </div>
        <Link
          to="/records/new"
          className="inline-flex min-h-12 w-full items-center justify-center rounded-lg bg-primary px-6 font-semibold text-white md:w-auto"
        >
          앨범 만들기
        </Link>
      </section>
    </div>
  );
}
