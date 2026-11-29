import { Link, Navigate, useSearchParams } from 'react-router';
import { errorMessage } from '../api/client.js';
import { getRecommendations } from '../api/places.js';
import ErrorMessage from '../components/ErrorMessage.jsx';
import Loading from '../components/Loading.jsx';
import PlaceCard from '../components/PlaceCard.jsx';
import { AGE_GROUPS, COMPANIONS, PURPOSES } from '../constants/codes.js';
import { useApi } from '../hooks/useApi.js';
import { useAuth } from '../hooks/useAuth.js';
import { useTitle } from '../hooks/useTitle.js';

function Grid({ places, query }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {places.map((p) => (
        <li key={p.id}>
          <PlaceCard place={p} query={query} />
        </li>
      ))}
    </ul>
  );
}

export default function ResultPage() {
  const [params, setParams] = useSearchParams();
  const { isLoggedIn } = useAuth();
  useTitle('추천 여행지');
  const query = {
    age: params.get('age') ?? '',
    purpose: params.get('purpose') ?? '',
    companion: params.get('companion') ?? undefined,
    includeVisited: params.get('includeVisited') ?? undefined,
  };
  const ready = Boolean(query.age && query.purpose);
  // 필수 조건이 없으면 리다이렉트되므로 API를 부르지 않는다. 로그인 상태가 바뀌면 가본 곳 제외 결과가 달라지므로 다시 부른다
  const { loading, data, error, reload } = useApi(
    () => (ready ? getRecommendations(query) : Promise.resolve(null)),
    [params.toString(), isLoggedIn],
  );

  if (!ready) return <Navigate to="/conditions" replace />;

  // 상세 화면의 "추천 이유"에 쓰도록 고른 조건을 넘긴다
  const reasonQuery = new URLSearchParams(
    Object.entries({ age: query.age, purpose: query.purpose, companion: query.companion }).filter(
      ([, v]) => v,
    ),
  ).toString();
  const includeVisited = query.includeVisited === 'true';
  function toggleVisited() {
    const next = new URLSearchParams(params);
    if (includeVisited) next.delete('includeVisited');
    else next.set('includeVisited', 'true');
    setParams(next, { replace: true });
  }

  const conditions = [
    AGE_GROUPS[query.age],
    PURPOSES[query.purpose],
    query.companion && COMPANIONS[query.companion],
  ].filter(Boolean);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">추천 여행지</h1>
          <p className="text-sm text-gray-600">{conditions.join(' · ')}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {isLoggedIn && (
            <button
              type="button"
              aria-pressed={includeVisited}
              onClick={toggleVisited}
              className="min-h-11 rounded-lg border border-gray-300 px-4 text-sm hover:bg-gray-50"
            >
              {includeVisited ? '가본 곳 빼기' : '가본 곳도 보기'}
            </button>
          )}
          <Link
            to={`/conditions?${params}`}
            className="inline-flex min-h-11 items-center rounded-lg border border-gray-300 px-4 text-sm hover:bg-gray-50"
          >
            조건 바꾸기
          </Link>
        </div>
      </div>

      {loading && <Loading />}
      {error && <ErrorMessage message={errorMessage(error)} onRetry={reload} />}
      {data && (
        <>
          {data.items.length > 0 ? (
            <Grid places={data.items} query={reasonQuery} />
          ) : (
            <p className="py-6 text-center text-gray-500">조건에 맞는 여행지가 없습니다</p>
          )}
          {data.similar.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-lg font-semibold">이런 곳은 어때요? (비슷한 여행지)</h2>
              <Grid places={data.similar} query={reasonQuery} />
            </section>
          )}
        </>
      )}
    </div>
  );
}
