import { Link } from 'react-router';
import { errorMessage } from '../api/client.js';
import { getMyRecords } from '../api/records.js';
import { getWishes } from '../api/wishes.js';
import ErrorMessage from '../components/ErrorMessage.jsx';
import FootprintMap from '../components/FootprintMap.jsx';
import PlaceCard from '../components/PlaceCard.jsx';
import Loading from '../components/Loading.jsx';
import RecordActions from '../components/RecordActions.jsx';
import RecordBadges from '../components/RecordBadges.jsx';
import { AGE_GROUPS, REGIONS } from '../constants/codes.js';
import { useApi } from '../hooks/useApi.js';
import { useAuth } from '../hooks/useAuth.js';
import { formatDate, stars } from '../utils/format.js';
import { thumbUrl } from '../utils/image.js';
import { useTitle } from '../hooks/useTitle.js';

export default function MyPage() {
  const { user, logout } = useAuth();
  useTitle('내 여행 앨범');
  const { loading, data, error, reload } = useApi(getMyRecords, []);
  const wishes = useApi(getWishes, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{user.nickname}님의 여행 앨범</h1>
          <p className="text-sm text-gray-500">
            {user.email} · {AGE_GROUPS[user.ageGroup]}
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            to="/records/new"
            className="inline-flex min-h-11 items-center rounded-lg bg-primary px-4 font-semibold text-white"
          >
            앨범 만들기
          </Link>
          <button
            type="button"
            onClick={logout}
            className="min-h-11 rounded-lg border border-gray-300 px-4 text-sm hover:bg-gray-50"
          >
            로그아웃
          </button>
        </div>
      </div>

      {loading && <Loading />}
      {error && <ErrorMessage message={errorMessage(error)} onRetry={reload} />}
      {data && <FootprintMap records={data.items} />}

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">가고 싶은 곳</h2>
        {wishes.loading && <Loading />}
        {wishes.error && (
          <ErrorMessage message={errorMessage(wishes.error)} onRetry={wishes.reload} />
        )}
        {wishes.data && wishes.data.items.length === 0 && (
          <p className="text-sm text-gray-500">
            여행지 사진의 하트를 누르면 가고 싶은 곳으로 모아 둘 수 있어요.
          </p>
        )}
        {wishes.data && wishes.data.items.length > 0 && (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {wishes.data.items.map((p) => (
              <li key={p.id}>
                <PlaceCard place={p} onWishChange={wishes.reload} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <h2 className="text-lg font-semibold">내 앨범</h2>
      {data && data.items.length === 0 && (
        <p className="py-12 text-center text-gray-500">
          아직 앨범이 없습니다. 다녀온 여행지를 앨범으로 남겨 보세요.
        </p>
      )}
      {data && data.items.length > 0 && (
        <ul className="space-y-3">
          {data.items.map((r) => (
            <li
              key={r.id}
              className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-3 md:flex-row"
            >
              <Link to={`/records/${r.id}`} className="flex min-w-0 flex-1 gap-3">
                <img
                  src={thumbUrl(r.images[0]?.url ?? r.place?.image, 200)}
                  alt={r.placeName}
                  className="size-20 shrink-0 rounded-lg bg-gray-100 object-contain"
                />
                <div className="min-w-0 space-y-1">
                  <h2 className="truncate font-semibold">{r.title || r.placeName}</h2>
                  <p className="text-xs text-gray-500">
                    {r.placeName} · {REGIONS[r.region]} · {formatDate(r.visitedAt)}
                  </p>
                  <p className="text-sm text-accent" aria-label={`별점 ${r.rating}점`}>
                    {stars(r.rating)}
                  </p>
                  <RecordBadges record={r} />
                </div>
              </Link>
              <RecordActions record={r} onChanged={reload} onDeleted={reload} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
