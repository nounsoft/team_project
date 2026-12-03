import { useCallback, useState } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router';
import { errorMessage } from '../api/client.js';
import { getPlace, getRecommendations, searchPlaces } from '../api/places.js';
import ChoiceGroup from '../components/ChoiceGroup.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import Loading from '../components/Loading.jsx';
import MapModal from '../components/MapModal.jsx';
import PlaceCard from '../components/PlaceCard.jsx';
import { AGE_GROUPS, COMPANIONS, PURPOSES, REGIONS } from '../constants/codes.js';
import { useApi } from '../hooks/useApi.js';
import { useAuth } from '../hooks/useAuth.js';
import { useTitle } from '../hooks/useTitle.js';

// 예산 구간(api.md v6): 1인 1박 = 1인 비용 최소 + 객실 최소 ÷ 2(2인 1실). 식사·숙소 가격을 모르면 null
const BUDGETS = { low: '10만 원 이하', mid: '10만~30만 원', high: '30만 원 넘게' };
function budgetOf(cost) {
  if (!cost || cost.missing.includes('food') || cost.missing.includes('stay')) return null;
  const won = cost.perPerson.min + Math.floor(cost.stay.min / 2);
  return won <= 100000 ? 'low' : won <= 300000 ? 'mid' : 'high';
}

// 추천과 상관없이 이름으로 여행지를 바로 찾는다(GET /api/places/search)
function PlaceSearch() {
  const [q, setQ] = useState('');
  const [state, setState] = useState({ loading: false, items: null, error: null });
  async function run() {
    const text = q.trim();
    if (!text) return;
    setState({ loading: true, items: null, error: null });
    try {
      const { items } = await searchPlaces({ q: text });
      setState({ loading: false, items, error: null });
    } catch (err) {
      setState({ loading: false, items: null, error: err });
    }
  }
  function submit(e) {
    e.preventDefault();
    run();
  }
  return (
    <section className="space-y-2 rounded-xl border border-gray-200 bg-white p-4">
      <form onSubmit={submit} className="flex gap-2" role="search">
        <label htmlFor="place-search" className="sr-only">
          여행지 이름으로 찾기
        </label>
        <input
          id="place-search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          maxLength={30}
          placeholder="여행지 이름으로 찾기 (예: 경복궁)"
          className="min-h-11 min-w-0 flex-1 rounded-lg border border-gray-300 px-3"
        />
        <button type="submit" className="min-h-11 rounded-lg bg-primary px-4 text-white">
          검색
        </button>
      </form>
      {state.loading && <Loading />}
      {state.error && <ErrorMessage message={errorMessage(state.error)} onRetry={run} />}
      {state.items &&
        (state.items.length > 0 ? (
          <ul className="flex flex-wrap gap-2">
            {state.items.map((p) => (
              <li key={p.id}>
                <Link
                  to={`/places/${p.id}`}
                  className="inline-flex min-h-11 items-center rounded-full border border-gray-300 px-4 hover:bg-gray-50"
                >
                  {p.name}
                  <span className="ml-1 text-xs text-gray-500">{REGIONS[p.region]}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-gray-500">이름에 그 글자가 들어간 여행지가 없습니다</p>
        ))}
    </section>
  );
}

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

// 결과 여행지를 한 지도에. 좌표는 추천 응답의 lat·lng(api.md v7)를 쓰고, 없는 곳만(v7 전 서버) 상세(getPlace)로 받는다.
// 필터가 바뀌면 부모가 key로 새로 만들어 앞 목록의 늦은 응답·오류 문구가 남지 않는다
function ResultMapButton({ places, query }) {
  const [markers, setMarkers] = useState(null); // 한 번 받은 좌표는 다시 열 때 그대로 쓴다
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const close = useCallback(() => setShow(false), []);

  async function open() {
    if (markers) return setShow(true);
    setLoading(true);
    setError('');
    try {
      const hasXY = (p) => p && Number.isFinite(p.lat) && Number.isFinite(p.lng);
      const results = await Promise.allSettled(
        places.map((p) => (hasXY(p) ? p : getPlace(p.id).then((d) => d?.place))),
      );
      const found = results
        .map((r) => (r.status === 'fulfilled' ? r.value : null))
        .filter(hasXY)
        .map((p) => ({
          kind: 'place',
          id: p.id,
          name: p.name,
          lat: p.lat,
          lng: p.lng,
          href: `/places/${p.id}${query ? `?${query}` : ''}`, // 카드처럼 추천 조건을 넘겨 "추천 이유"가 맞게
        }));
      if (found.length) {
        setMarkers(found);
        setShow(true);
      } else {
        setError('지도에 표시할 위치 정보를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요');
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-1">
      <button
        type="button"
        onClick={open}
        disabled={loading}
        className="inline-flex min-h-11 items-center rounded-lg border border-gray-300 bg-white px-4 text-sm hover:bg-gray-50 disabled:opacity-50"
      >
        {loading ? '지도 불러오는 중…' : `지도로 보기 (${places.length}곳)`}
      </button>
      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
      {show && markers && (
        <MapModal title={`추천 여행지 ${markers.length}곳`} markers={markers} onClose={close} />
      )}
    </div>
  );
}

function Results({ data, region, budget, query, onClear }) {
  const inRegion = (p) => !region || p.region === region;
  const keep = (p) => inRegion(p) && (!budget || budgetOf(p.cost) === budget);
  const items = data.items.filter(keep);
  const similar = data.similar.filter(keep);
  const unknown = budget
    ? [...data.items, ...data.similar].filter((p) => inRegion(p) && budgetOf(p.cost) === null)
        .length
    : 0;
  const filtered = Boolean(region || budget);
  return (
    <>
      {items.length + similar.length > 0 && (
        <ResultMapButton
          key={[...items, ...similar].map((p) => p.id).join()}
          places={[...items, ...similar]}
          query={query}
        />
      )}
      {filtered && (
        <p className="text-sm text-gray-600">
          {items.length + similar.length}곳
          {unknown > 0 && ` · 가격 정보가 없어 예산을 알 수 없는 ${unknown}곳은 뺐어요`}
        </p>
      )}
      {items.length > 0 ? (
        <Grid places={items} query={query} />
      ) : (
        <div className="space-y-3 py-6 text-center text-gray-500">
          <p>조건에 맞는 여행지가 없습니다</p>
          {filtered && (
            <button
              type="button"
              onClick={onClear}
              className="min-h-11 rounded-lg border border-gray-300 px-4 text-sm text-gray-800 hover:bg-gray-50"
            >
              지역·예산 필터 풀기
            </button>
          )}
        </div>
      )}
      {similar.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">이런 곳은 어때요? (비슷한 여행지)</h2>
          <Grid places={similar} query={query} />
        </section>
      )}
    </>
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
  // 지역·예산은 받아 온 결과를 화면에서 거르는 값이라 바뀌어도 다시 부르지 않는다
  const apiKey = [query.age, query.purpose, query.companion, query.includeVisited].join('|');
  const { loading, data, error, reload } = useApi(
    () => (ready ? getRecommendations(query) : Promise.resolve(null)),
    [apiKey, isLoggedIn],
  );
  // 주소에 직접 넣은 잘못된 값은 '전체'로 본다
  const region = REGIONS[params.get('region')] ? params.get('region') : '';
  const budget = BUDGETS[params.get('budget')] ? params.get('budget') : '';
  function setFilters(changes) {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    setParams(next, { replace: true });
  }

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

      <PlaceSearch />

      <div className="flex flex-wrap items-end gap-4">
        <label className="space-y-2">
          <span className="block font-semibold">지역</span>
          <select
            value={region}
            onChange={(e) => setFilters({ region: e.target.value })}
            className="min-h-11 rounded-lg border border-gray-300 bg-white px-3"
          >
            <option value="">전체 지역</option>
            {Object.entries(REGIONS).map(([code, text]) => (
              <option key={code} value={code}>
                {text}
              </option>
            ))}
          </select>
        </label>
        <ChoiceGroup
          label="예산 (1인 1박, 2인 1실 기준)"
          options={BUDGETS}
          value={budget}
          onChange={(v) => setFilters({ budget: v })}
        />
      </div>

      {loading && <Loading />}
      {error && <ErrorMessage message={errorMessage(error)} onRetry={reload} />}
      {data && (
        <Results
          data={data}
          region={region}
          budget={budget}
          query={reasonQuery}
          onClear={() => setFilters({ region: '', budget: '' })}
        />
      )}
    </div>
  );
}
