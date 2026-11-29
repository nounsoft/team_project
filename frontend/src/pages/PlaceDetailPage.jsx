import { Link, useParams } from 'react-router';
import { errorMessage } from '../api/client.js';
import { getPlace } from '../api/places.js';
import CostSummary from '../components/CostSummary.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import Loading from '../components/Loading.jsx';
import MoreText from '../components/MoreText.jsx';
import PhotoStrip from '../components/PhotoStrip.jsx';
import PlaceCard from '../components/PlaceCard.jsx';
import RestaurantList from '../components/RestaurantList.jsx';
import ReviewList from '../components/ReviewList.jsx';
import StayList from '../components/StayList.jsx';
import TagList from '../components/TagList.jsx';
import { REGIONS } from '../constants/codes.js';
import { useApi } from '../hooks/useApi.js';
import { useAuth } from '../hooks/useAuth.js';
import { formatWon } from '../utils/format.js';
import { external, kakaoMapUrl, naverMapUrl, telUrl } from '../utils/links.js';

const linkButton =
  'inline-flex min-h-11 items-center rounded-lg border border-gray-300 px-3 text-sm hover:bg-gray-50';

function Section({ title, children }) {
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}

export default function PlaceDetailPage() {
  const { id } = useParams();
  const { isLoggedIn } = useAuth();
  const { loading, data, error, reload } = useApi(() => getPlace(id), [id, isLoggedIn]);

  if (loading) return <Loading />;
  if (error) {
    return (
      <ErrorMessage
        message={errorMessage(error)}
        onRetry={error.code === 'NOT_FOUND' ? undefined : reload}
      />
    );
  }

  const { place, restaurants, stays, nearby, cost, reviews, visited } = data;
  const recordPath = `/places/${place.id}/record`;
  const tel = telUrl(place.tel);
  const info = [
    ['주소', place.address],
    ['운영 시간', place.hours],
    ['입장료', place.fee === 0 ? '무료' : formatWon(place.fee)],
  ];

  return (
    <article className="space-y-8">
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
        <TagList ages={place.ages} purposes={place.purposes} companions={place.companions} />
        <div className="flex flex-wrap gap-2 pt-2">
          <Link
            to={isLoggedIn ? recordPath : `/login?redirect=${encodeURIComponent(recordPath)}`}
            className="inline-flex min-h-11 items-center rounded-lg bg-primary px-4 font-semibold text-white"
          >
            다녀왔어요
          </Link>
          <a href={naverMapUrl(place.name, place.region)} {...external} className={linkButton}>
            네이버 지도
          </a>
          <a href={kakaoMapUrl(place.name, place.region)} {...external} className={linkButton}>
            카카오맵
          </a>
          {tel && (
            <a href={tel} className={linkButton}>
              전화
            </a>
          )}
        </div>
      </header>

      <Section title="예상 비용">
        <CostSummary cost={cost} />
      </Section>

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
