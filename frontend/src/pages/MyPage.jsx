import { useState } from 'react';
import { Link } from 'react-router';
import { errorMessage } from '../api/client.js';
import { getMyRecords } from '../api/records.js';
import { getWishes } from '../api/wishes.js';
import ErrorMessage from '../components/ErrorMessage.jsx';
import FootprintMap from '../components/FootprintMap.jsx';
import PlaceCard from '../components/PlaceCard.jsx';
import Loading from '../components/Loading.jsx';
import RecordBadges from '../components/RecordBadges.jsx';
import { AGE_GROUPS, REGIONS } from '../constants/codes.js';
import { useApi } from '../hooks/useApi.js';
import { useAuth } from '../hooks/useAuth.js';
import { fillItems } from '../utils/album.js';
import { formatDate } from '../utils/format.js';
import { thumbUrl } from '../utils/image.js';
import { useTitle } from '../hooks/useTitle.js';

const tilts = ['-rotate-1', 'rotate-1', 'rotate-0', '-rotate-2'];

// 앨범 한 권 = 표지 카드. 수정·공개·삭제는 앨범 안(RecordDetailPage)에서 한다
function AlbumCover({ record, tilt }) {
  const cover = record.images[0]?.url;
  const fills = fillItems(record);
  const done = fills.filter((f) => f.done).length;
  return (
    <Link
      to={`/records/${record.id}`}
      className={`block bg-white p-2 pb-3 shadow-md transition hover:-translate-y-1 hover:shadow-lg ${tilt}`}
    >
      <div className="relative aspect-square overflow-hidden bg-slate-700">
        <img
          src={thumbUrl(cover ?? record.place?.image, 400)}
          alt={record.placeName}
          loading="lazy"
          // TourAPI 여행지 사진은 자르지 않는다(저작권 제3유형 변경 금지)
          className={`size-full ${cover ? 'object-cover' : 'object-contain'}`}
        />
        <span
          role="img"
          aria-label={`별점 ${record.rating}점`}
          className="absolute top-2 right-2 flex size-11 -rotate-6 items-center justify-center rounded-full border-2 border-amber-600 bg-white text-sm font-bold text-amber-700"
        >
          ★{record.rating}
        </span>
      </div>
      <div className="space-y-1 px-1 pt-2">
        <p className="text-xs text-stone-500">
          {formatDate(record.visitedAt)} · {REGIONS[record.region]}
        </p>
        <h3 className="line-clamp-2 font-semibold">{record.title || record.placeName}</h3>
        <div className="flex flex-wrap items-center gap-1">
          <RecordBadges record={record} />
          {done < fills.length && (
            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-800">
              일기 {done}/{fills.length}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}

// 내 앨범 책장: 연도별 칸 + 지역 걸러 보기. 목록은 서버가 최신 방문순으로 준다
function AlbumShelf({ records }) {
  const [region, setRegion] = useState('');
  const regions = Object.keys(REGIONS).filter((code) => records.some((r) => r.region === code));
  const shown = region ? records.filter((r) => r.region === region) : records;
  const years = [...new Set(shown.map((r) => r.visitedAt.slice(0, 4)))];
  const chip = (active) =>
    `min-h-11 rounded-full border px-4 text-sm ${active ? 'border-primary bg-primary text-white' : 'border-gray-300 bg-white hover:bg-gray-50'}`;

  return (
    <div className="space-y-6">
      {regions.length > 1 && (
        <div className="flex flex-wrap gap-2" role="group" aria-label="지역으로 걸러 보기">
          <button
            type="button"
            aria-pressed={!region}
            onClick={() => setRegion('')}
            className={chip(!region)}
          >
            전체 {records.length}
          </button>
          {regions.map((code) => (
            <button
              key={code}
              type="button"
              aria-pressed={region === code}
              onClick={() => setRegion(code)}
              className={chip(region === code)}
            >
              {REGIONS[code]} {records.filter((r) => r.region === code).length}
            </button>
          ))}
        </div>
      )}
      {years.map((year) => {
        const items = shown.filter((r) => r.visitedAt.startsWith(year));
        return (
          <section key={year} className="space-y-4 rounded-2xl bg-stone-100 p-4 md:p-6">
            <h3 className="text-lg font-bold">
              {year}년{' '}
              <span className="text-sm font-normal text-stone-500">· {items.length}권</span>
            </h3>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 md:grid-cols-4">
              {items.map((r, i) => (
                <li key={r.id}>
                  <AlbumCover record={r} tilt={tilts[i % tilts.length]} />
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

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

      <section className="space-y-4">
        <h2 className="text-lg font-semibold">내 앨범</h2>
        {data && data.items.length === 0 && (
          <p className="py-12 text-center text-gray-500">
            아직 앨범이 없습니다. 다녀온 여행지를 앨범으로 남겨 보세요.
          </p>
        )}
        {data && data.items.length > 0 && <AlbumShelf records={data.items} />}
      </section>
    </div>
  );
}
