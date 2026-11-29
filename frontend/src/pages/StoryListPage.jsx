import { useSearchParams } from 'react-router';
import { errorMessage } from '../api/client.js';
import { getStories } from '../api/records.js';
import ErrorMessage from '../components/ErrorMessage.jsx';
import Loading from '../components/Loading.jsx';
import ReviewList from '../components/ReviewList.jsx';
import { REGIONS } from '../constants/codes.js';
import { useApi } from '../hooks/useApi.js';
import { useTitle } from '../hooks/useTitle.js';

const button =
  'min-h-11 rounded-lg border border-gray-300 px-4 text-sm hover:bg-gray-50 disabled:opacity-40';

export default function StoryListPage() {
  useTitle('추천 글');
  const [params, setParams] = useSearchParams();
  const region = params.get('region') ?? '';
  const page = Math.max(1, Number(params.get('page')) || 1);
  const { loading, data, error, reload } = useApi(
    () => getStories({ region, page }),
    [region, page],
  );

  function go(next) {
    const query = new URLSearchParams();
    if (next.region) query.set('region', next.region);
    if (next.page > 1) query.set('page', next.page);
    setParams(query);
    window.scrollTo(0, 0);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">추천 글</h1>
          <p className="text-sm text-gray-600">회원들이 공개한 여행 앨범입니다</p>
        </div>
        <label className="flex items-center gap-2 text-sm">
          지역
          <select
            value={region}
            onChange={(e) => go({ region: e.target.value, page: 1 })}
            className="min-h-11 rounded-lg border border-gray-300 px-3"
          >
            <option value="">전체</option>
            {Object.entries(REGIONS).map(([code, label]) => (
              <option key={code} value={code}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {loading && <Loading />}
      {error && <ErrorMessage message={errorMessage(error)} onRetry={reload} />}
      {data && (
        <>
          <ReviewList reviews={data.items} />
          {(page > 1 || data.hasMore) && (
            <nav className="flex justify-center gap-2" aria-label="페이지">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => go({ region, page: page - 1 })}
                className={button}
              >
                이전
              </button>
              <span className="flex items-center px-2 text-sm">{page}</span>
              <button
                type="button"
                disabled={!data.hasMore}
                onClick={() => go({ region, page: page + 1 })}
                className={button}
              >
                다음
              </button>
            </nav>
          )}
        </>
      )}
    </div>
  );
}
