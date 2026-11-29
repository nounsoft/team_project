import { Link } from 'react-router';
import { getRecommendations } from '../api/places.js';
import { getStories } from '../api/records.js';
import ConditionForm from '../components/ConditionForm.jsx';
import Loading from '../components/Loading.jsx';
import PlaceCard from '../components/PlaceCard.jsx';
import ReviewList from '../components/ReviewList.jsx';
import { REGIONS } from '../constants/codes.js';
import { useApi } from '../hooks/useApi.js';
import { useAuth } from '../hooks/useAuth.js';

const POINTS = [
  '전국 16개 시·도 여행지',
  '근처 맛집·숙소와 1인 예상 비용',
  '다녀온 곳은 다음 추천에서 빠져요',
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

// 첫 화면 배경: TourAPI 협재해수욕장 일몰(contentid 127490). 공공누리 제1유형(cpyrhtDivCd Type1)이라
// 출처만 밝히면 자르고 어둡게 덮어도 된다. 다른 화면의 TourAPI 사진은 유형을 따로 확인하지 않았으니 바꾸지 않는다
const HERO_IMAGE = 'https://tong.visitkorea.or.kr/cms/resource/63/4107963_image2_1.JPG';

function Hero() {
  return (
    <section className="relative mx-[calc(50%-50vw)] -mt-6 overflow-hidden bg-slate-800">
      <img
        src={HERO_IMAGE}
        alt=""
        className="absolute inset-0 size-full object-cover object-[50%_60%]"
      />
      {/* 사진 밝기와 상관없이 흰 글자가 읽히도록 왼쪽(폰은 위쪽)을 더 어둡게 덮는다 */}
      <div className="absolute inset-0 bg-linear-to-b from-slate-900/70 to-slate-900/25 md:bg-linear-to-r md:from-slate-900/65 md:via-slate-900/25 md:to-transparent" />
      <p className="absolute right-3 bottom-2 text-xs text-white/80">
        사진: 한국관광공사 · 제주 협재해수욕장
      </p>
      <div className="relative mx-auto grid max-w-5xl items-center gap-6 px-4 py-8 md:grid-cols-[1fr_440px] md:gap-10 md:py-14">
        <div className="text-white">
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
        <div className="rounded-2xl bg-white p-5 text-gray-900 shadow-xl md:p-6">
          <ConditionForm />
        </div>
      </div>
    </section>
  );
}

// 메인 화면의 목록은 보조 정보라, 서버 오류면 오류 문구 대신 섹션을 숨긴다
export default function HomePage() {
  const { user } = useAuth();
  const age = user?.ageGroup ?? '20s';
  const places = useApi(() => getRecommendations({ age, purpose: 'photo' }), [age]);
  const stories = useApi(() => getStories({ page: 1 }), []);
  const placeItems = places.data?.items.slice(0, 4) ?? [];
  const storyItems = stories.data?.items.slice(0, 4) ?? [];

  return (
    <div className="space-y-12">
      <Hero />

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
            <Link to={`/results?age=${age}&purpose=photo`} className="text-sm text-primary">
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

      {(stories.loading || storyItems.length > 0) && (
        <Section
          title="다녀온 사람들의 추천 글"
          more={
            <Link to="/stories" className="text-sm text-primary">
              더 보기
            </Link>
          }
        >
          {stories.loading ? <Loading /> : <ReviewList reviews={storyItems} />}
        </Section>
      )}
    </div>
  );
}
