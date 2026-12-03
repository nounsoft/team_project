import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { errorMessage } from '../api/client.js';
import { getMyRecords } from '../api/records.js';
import { getWishes } from '../api/wishes.js';
import ErrorMessage from '../components/ErrorMessage.jsx';
import FootprintMap, { FootprintBadges } from '../components/FootprintMap.jsx';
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
import RecordDetailPage from './RecordDetailPage.jsx';

const tilts = ['-rotate-1', 'rotate-1', 'rotate-0', '-rotate-2'];

// 마이페이지 팝업. <dialog>가 Esc 닫기·포커스 가두기를 해 준다. 바깥(어두운 곳)을 눌러도 닫힌다
function Modal({ title, onClose, children }) {
  const ref = useRef(null);
  useEffect(() => {
    // 개발 모드(StrictMode)는 effect를 두 번 부른다. 이미 열린 창에 showModal()하면 오류
    if (!ref.current.open) ref.current.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && ref.current.close()}
      className="m-auto max-h-[90vh] w-[min(64rem,95vw)] overflow-y-auto rounded-2xl p-0 backdrop:bg-black/60"
    >
      <div className="sticky top-0 z-20 flex items-center justify-between gap-2 border-b border-gray-200 bg-white px-4">
        <h2 className="truncate font-semibold">{title}</h2>
        <button
          type="button"
          onClick={() => ref.current.close()}
          className="min-h-11 shrink-0 rounded-lg px-3 text-sm hover:bg-gray-100"
        >
          닫기
        </button>
      </div>
      {children}
    </dialog>
  );
}

// 앨범 한 권 = 표지 카드. 누르면 팝업(onOpen)으로 열고, Ctrl·가운데 클릭은 원래대로 새 탭
function AlbumCover({ record, tilt, onOpen }) {
  const cover = record.images[0]?.url;
  const fills = fillItems(record);
  const done = fills.filter((f) => f.done).length;
  function open(e) {
    if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    onOpen(record.id);
  }
  return (
    <Link
      to={`/records/${record.id}`}
      onClick={open}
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
        <h4 className="line-clamp-2 font-semibold">{record.title || record.placeName}</h4>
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

function AlbumGrid({ records, onOpen, className = '' }) {
  return (
    <ul
      className={`grid grid-cols-2 gap-x-4 gap-y-6 p-2 sm:grid-cols-3 md:grid-cols-4 ${className}`}
    >
      {records.map((r, i) => (
        <li key={r.id}>
          <AlbumCover record={r} tilt={tilts[i % tilts.length]} onOpen={onOpen} />
        </li>
      ))}
    </ul>
  );
}

// 내 앨범 책장: 지역 칩으로 거르고, 연도 탭으로 한 해씩 본다. 목록은 서버가 최신 방문순으로 준다
function AlbumShelf({ records, onOpen }) {
  const [picked, setPicked] = useState('');
  const [pickedRegion, setRegion] = useState('');
  const regions = Object.keys(REGIONS).filter((code) => records.some((r) => r.region === code));
  // 팝업에서 그 지역 마지막 앨범을 지우면 전체로 돌아간다
  const region = regions.includes(pickedRegion) ? pickedRegion : '';
  const shown = region ? records.filter((r) => r.region === region) : records;
  const years = [...new Set(shown.map((r) => r.visitedAt.slice(0, 4)))];
  // 지역을 바꿔 고른 연도가 없어지면 가장 최근 연도
  const year = years.includes(picked) ? picked : years[0];
  const count = (y) => shown.filter((r) => r.visitedAt.startsWith(y)).length;
  const chip = (active) =>
    `min-h-11 rounded-full border px-4 text-sm ${active ? 'border-primary bg-primary text-white' : 'border-gray-300 bg-white hover:bg-gray-50'}`;

  return (
    <div className="space-y-4">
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
      <section className="space-y-3 rounded-2xl bg-stone-100 p-3 md:p-5">
        <div className="flex flex-wrap gap-x-4" role="group" aria-label="연도로 보기">
          {years.map((y) => (
            <button
              key={y}
              type="button"
              aria-pressed={y === year}
              onClick={() => setPicked(y)}
              className={`min-h-11 border-b-2 px-1 ${
                y === year
                  ? 'border-primary text-lg font-bold text-gray-900'
                  : 'border-transparent text-stone-500 hover:text-gray-900'
              }`}
            >
              {y}년 <span className="text-sm font-normal text-stone-500">· {count(y)}권</span>
            </button>
          ))}
        </div>
        {/* 한 해 앨범이 많으면 PC에서는 이 칸 안에서 스크롤 */}
        <AlbumGrid
          records={shown.filter((r) => r.visitedAt.startsWith(year))}
          onOpen={onOpen}
          className="lg:max-h-[46rem] lg:overflow-y-auto"
        />
      </section>
    </div>
  );
}

export default function MyPage() {
  const { user } = useAuth();
  useTitle('내 여행 앨범');
  const { data, error, reload } = useApi(getMyRecords, []);
  const wishes = useApi(getWishes, []);
  // 팝업을 닫고 다시 불러오는 동안에도 앞 목록을 보여 준다(고른 지역·연도가 풀리지 않게)
  const [records, setRecords] = useState(null);
  if (data && data.items !== records) setRecords(data.items);
  const [panel, setPanel] = useState(''); // 'wish' | 'badge'
  const [openId, setOpenId] = useState(null);
  const [popRegion, setPopRegion] = useState('');
  const tab = (name) =>
    `min-h-11 rounded-lg px-3 text-lg font-semibold ${panel === name ? 'bg-primary/10 text-primary' : 'hover:bg-gray-100'}`;

  return (
    <div className="grid gap-8 lg:grid-cols-[22rem_minmax(0,1fr)]">
      <aside className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold">{user.nickname}님의 여행 앨범</h1>
            <p className="text-sm text-gray-500">
              {user.email} · {AGE_GROUPS[user.ageGroup]}
            </p>
          </div>
          <Link
            to="/records/new"
            className="inline-flex min-h-11 items-center rounded-lg bg-primary px-4 font-semibold text-white"
          >
            앨범 만들기
          </Link>
        </div>

        {records && <FootprintMap records={records} onRegion={setPopRegion} />}

        <section className="space-y-3">
          <div className="flex gap-2">
            {[
              ['wish', '가고 싶은 곳'],
              ['badge', '발자국 배지'],
            ].map(([name, label]) => (
              <button
                key={name}
                type="button"
                aria-expanded={panel === name}
                onClick={() => setPanel(panel === name ? '' : name)}
                className={tab(name)}
              >
                {label}
              </button>
            ))}
          </div>
          {panel === 'wish' && (
            <>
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
                <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
                  {wishes.data.items.map((p) => (
                    <li key={p.id}>
                      <PlaceCard place={p} onWishChange={wishes.reload} />
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
          {panel === 'badge' && !records && !error && <Loading />}
          {panel === 'badge' && records && <FootprintBadges records={records} />}
        </section>
      </aside>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold">내 앨범</h2>
        {!records && !error && <Loading />}
        {error && <ErrorMessage message={errorMessage(error)} onRetry={reload} />}
        {records && records.length === 0 && (
          <p className="py-12 text-center text-gray-500">
            아직 앨범이 없습니다. 다녀온 여행지를 앨범으로 남겨 보세요.
          </p>
        )}
        {records && records.length > 0 && <AlbumShelf records={records} onOpen={setOpenId} />}
      </section>

      {popRegion && records && (
        <Modal title={`${REGIONS[popRegion]} 앨범`} onClose={() => setPopRegion('')}>
          <AlbumGrid
            records={records.filter((r) => r.region === popRegion)}
            onOpen={setOpenId}
            className="p-4"
          />
        </Modal>
      )}
      {openId && (
        <Modal
          title="앨범 보기"
          onClose={() => {
            setOpenId(null);
            reload(); // 팝업 안에서 공개 전환·수정했을 수 있다
          }}
        >
          <RecordDetailPage
            recordId={openId}
            onDeleted={() => {
              setOpenId(null);
              setPopRegion('');
              reload();
            }}
          />
        </Modal>
      )}
    </div>
  );
}
