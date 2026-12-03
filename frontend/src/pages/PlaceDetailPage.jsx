import { useCallback, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import { errorMessage } from '../api/client.js';
import { getPlace } from '../api/places.js';
import CostSummary from '../components/CostSummary.jsx';
import CourseSection from '../components/CourseSection.jsx';
import CrowdChart from '../components/CrowdChart.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import MapModal from '../components/MapModal.jsx';
import Loading from '../components/Loading.jsx';
import MoreText from '../components/MoreText.jsx';
import PhotoStrip from '../components/PhotoStrip.jsx';
import PlaceCard from '../components/PlaceCard.jsx';
import RestaurantList from '../components/RestaurantList.jsx';
import ReviewList from '../components/ReviewList.jsx';
import StayList from '../components/StayList.jsx';
import TagList from '../components/TagList.jsx';
import WishButton from '../components/WishButton.jsx';
import { AGE_GROUPS, COMPANIONS, PURPOSES, REGIONS } from '../constants/codes.js';
import { useApi } from '../hooks/useApi.js';
import { useAuth } from '../hooks/useAuth.js';
import { formatWon } from '../utils/format.js';
import { kakaoMapUrl, mapPopup, naverMapUrl, telUrl } from '../utils/links.js';
import { useTitle } from '../hooks/useTitle.js';

const linkButton =
  'inline-flex min-h-11 items-center rounded-lg border border-gray-300 px-3 text-sm hover:bg-gray-50';

// 추천 결과에서 왔으면 고른 조건 중 이 여행지와 맞는 것으로, 아니면 여행지 태그로 "추천 이유"를 만든다
function recommendReason(place, params) {
  const age = params.get('age');
  const purpose = params.get('purpose');
  const companion = params.get('companion');
  const matched = [
    place.ages.includes(age) && AGE_GROUPS[age],
    place.purposes.includes(purpose) && PURPOSES[purpose],
    place.companions.includes(companion) && COMPANIONS[companion],
  ].filter(Boolean);
  if (matched.length) return `${matched.join(' · ')} 여행에 추천`;
  const purposes = place.purposes.map((c) => PURPOSES[c]).join(', ');
  const ages = place.ages.map((c) => AGE_GROUPS[c]).join(', ');
  return `${purposes} 여행에 추천 · ${ages}에게 잘 맞아요`;
}

function Section({ title, children }) {
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}

// placeId를 주면 마이페이지 팝업 안에서 쓰는 것(주소 대신 props)
export default function PlaceDetailPage({ placeId }) {
  const route = useParams();
  const id = placeId ?? route.id;
  const [params] = useSearchParams();
  const { isLoggedIn } = useAuth();
  const { loading, data, error, reload } = useApi(() => getPlace(id), [id, isLoggedIn]);
  // 지도를 연 여행지 id(다른 여행지로 옮기면 자동으로 닫힘)
  const [mapFor, setMapFor] = useState(null);
  const closeMap = useCallback(() => setMapFor(null), []);
  const markers = useMemo(
    () =>
      data
        ? [
            { kind: 'place', ...data.place },
            ...data.restaurants.map((r) => ({ kind: 'restaurant', ...r })),
            ...data.stays.map((s) => ({ kind: 'stay', ...s })),
          ].filter((m) => Number.isFinite(m.lat) && Number.isFinite(m.lng))
        : [],
    [data],
  );
  // 팝업에서는 탭 제목을 마이페이지 그대로 둔다
  useTitle(placeId ? '내 여행 앨범' : data?.place.name);

  if (loading) return <Loading />;
  if (error) {
    return (
      <ErrorMessage
        message={errorMessage(error)}
        onRetry={error.code === 'NOT_FOUND' ? undefined : reload}
      />
    );
  }

  const { place, restaurants, stays, nearby, cost, reviews, visited, wished, crowd = [] } = data;
  const recordPath = `/places/${place.id}/record`;
  const tel = telUrl(place.tel);
  const info = [
    ['주소', place.address],
    ['운영 시간', place.hours],
    ['입장료', place.fee === 0 ? '무료' : formatWon(place.fee)],
  ];

  return (
    <article className="space-y-8">
      {mapFor === id && markers.length > 0 && (
        <MapModal title={`${place.name} 주변`} markers={markers} onClose={closeMap} />
      )}
      <PhotoStrip urls={[place.image, ...place.images]} alt={place.name} />

      <header className="space-y-2">
        <p className="text-sm text-gray-500">{REGIONS[place.region]}</p>
        <h1 className="text-2xl font-bold md:text-3xl">
          {place.name}
          {visited && (
            <span className="ml-2 align-middle text-sm font-normal text-gray-500">가본 곳</span>
          )}
        </h1>
        <p className="text-gray-700">{place.summary}</p>
        <p className="inline-block rounded-lg bg-accent/15 px-3 py-1.5 text-sm font-semibold text-amber-900">
          추천 이유: {recommendReason(place, params)}
        </p>
        <TagList ages={place.ages} purposes={place.purposes} companions={place.companions} />
        <div className="flex flex-wrap gap-2 pt-2">
          <Link
            to={isLoggedIn ? recordPath : `/login?redirect=${encodeURIComponent(recordPath)}`}
            className="inline-flex min-h-11 items-center rounded-lg bg-primary px-4 font-semibold text-white"
          >
            다녀왔어요
          </Link>
          <WishButton key={place.id} placeId={place.id} wished={wished} />
          {markers.length > 0 && (
            <button type="button" onClick={() => setMapFor(id)} className={linkButton}>
              지도에서 보기
            </button>
          )}
          <a href={naverMapUrl(place.name, place.region)} {...mapPopup} className={linkButton}>
            네이버 지도
          </a>
          <a href={kakaoMapUrl(place.name, place.region)} {...mapPopup} className={linkButton}>
            카카오맵
          </a>
          {tel && (
            <a href={tel} className={linkButton}>
              전화
            </a>
          )}
        </div>
      </header>

      {crowd.length > 0 && (
        <Section title="혼잡도 예측">
          <CrowdChart crowd={crowd} />
        </Section>
      )}

      <Section title="예상 비용">
        <CostSummary cost={cost} />
      </Section>

      {(restaurants.length > 0 || stays.length > 0) && (
        <Section title="1박 2일 추천 코스">
          <CourseSection data={data} />
        </Section>
      )}

      <Section title="소개">
        <MoreText text={place.description} />
        <dl className="grid grid-cols-[5rem_1fr] gap-y-1 text-sm">
          {info.map(([label, value]) => (
            <div key={label} className="contents">
              <dt className="text-gray-500">{label}</dt>
              <dd>{value ?? '정보 없음'}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <div className="grid gap-8 md:grid-cols-2">
        <Section title="근처 맛집">
          <RestaurantList restaurants={restaurants} region={place.region} />
        </Section>
        <Section title="근처 숙소">
          <StayList stays={stays} region={place.region} />
        </Section>
      </div>

      {nearby.length > 0 && (
        <Section title="함께 가볼 만한 곳">
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {nearby.map((p) => (
              <li key={p.id}>
                <PlaceCard place={p} />
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section title={`추천 글 ${reviews.length}`}>
        <ReviewList
          reviews={reviews}
          empty="아직 추천 글이 없습니다. 다녀왔다면 첫 글을 남겨 주세요"
        />
      </Section>
    </article>
  );
}
