import { useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { errorMessage } from '../api/client.js';
import { getPlace } from '../api/places.js';
import { getRecord } from '../api/records.js';
import ErrorMessage from '../components/ErrorMessage.jsx';
import ExpenseSummary from '../components/ExpenseSummary.jsx';
import Loading from '../components/Loading.jsx';
import PhotoViewer from '../components/PhotoViewer.jsx';
import PlaceLinkList from '../components/PlaceLinkList.jsx';
import RecordActions from '../components/RecordActions.jsx';
import RecordBadges from '../components/RecordBadges.jsx';
import ShareButton from '../components/ShareButton.jsx';
import { REGIONS } from '../constants/codes.js';
import { useApi } from '../hooks/useApi.js';
import { useAuth } from '../hooks/useAuth.js';
import { useTitle } from '../hooks/useTitle.js';
import { diaryDate, fillItems } from '../utils/album.js';
import { thumbUrl } from '../utils/image.js';

const MAX_GRID = 6;

function Stars({ rating }) {
  return (
    <span className="flex" aria-hidden="true">
      {[1, 2, 3, 4, 5].map((n) => (
        <svg
          key={n}
          viewBox="0 0 24 24"
          className={`size-4 ${n <= rating ? 'fill-accent' : 'fill-gray-200'}`}
        >
          <path d="M12 2l3 6.5 7 .8-5.2 4.8 1.5 7L12 17.6 5.7 21l1.5-7L2 9.3l7-.8z" />
        </svg>
      ))}
    </span>
  );
}

// recordId를 주면 마이페이지 팝업 안에서 쓰는 것(주소 대신 props, 삭제 뒤 onDeleted)
export default function RecordDetailPage({ recordId, onDeleted }) {
  const params = useParams();
  const id = recordId ?? params.id;
  const navigate = useNavigate();
  const { isLoggedIn } = useAuth();
  const { loading, data, error, reload } = useApi(() => getRecord(id), [id, isLoggedIn]);
  // 팝업에서는 탭 제목을 마이페이지 그대로 둔다
  useTitle(recordId ? '내 여행 앨범' : data && (data.record.title || data.record.placeName));
  // 공개 전환 직후 바뀐 앨범을 바로 보여준다(다시 불러오기 전까지)
  const [changed, setChanged] = useState(null);
  const photoDialog = useRef(null);
  // 크게 보기를 몇 번째 사진부터 열지. 열 때마다 n을 올려 뷰어를 새로 만든다
  const [photoOpen, setPhotoOpen] = useState(null);
  const openPhoto = (i) => {
    setPhotoOpen((o) => ({ start: i, n: (o?.n ?? 0) + 1 }));
    photoDialog.current.showModal();
  };

  const record = data && (changed?.id === id ? changed : data.record);
  // 표지는 여행지 대표 사진(getPlace 실패는 내 첫 사진으로 넘어감)
  const placeId = record?.placeId ?? null;
  const place = useApi(() => (placeId ? getPlace(placeId) : Promise.resolve(null)), [placeId]);

  if (loading) return <Loading />;
  if (error) {
    return (
      <ErrorMessage
        message={errorMessage(error)}
        onRetry={error.code === 'NOT_FOUND' ? undefined : reload}
      />
    );
  }

  const { isMine } = data;
  const photos = record.images.map((img) => thumbUrl(img.url, 1200));
  const placeImage = place.data?.place.image;
  const fills = isMine ? fillItems(record) : [];
  const doneCount = fills.filter((f) => f.done).length;
  const todo = fills.filter((f) => !f.done);

  return (
    <div className={`bg-white ${recordId ? 'pb-8' : 'mx-[calc(50%-50vw)] -my-6 pb-12'}`}>
      {/* 표지는 본문 폭 카드. 화면 폭 띠는 가로 사진 양옆이 비어 보여서 */}
      <section className="mx-auto max-w-3xl px-4 pt-6">
        {/* 사진과 제목을 한 칸에 겹쳐 쌓아, 제목이 길면 카드가 같이 늘어난다(잘리지 않게) */}
        <div className="grid min-h-48 overflow-hidden rounded-2xl bg-slate-800">
          {placeImage ? (
            // TourAPI 사진은 자르지 않는다(저작권 제3유형 변경 금지). 원본 비율 그대로 카드 폭에 맞춤
            <img
              src={placeImage}
              alt=""
              className="col-start-1 row-start-1 max-h-[36rem] w-full self-center object-contain"
            />
          ) : (
            // 여행지 사진을 불러오는 동안 내 사진이 먼저 보였다 바뀌지 않게 기다린다
            !place.loading &&
            photos.length > 0 && (
              <img
                src={photos[0]}
                alt=""
                className="col-start-1 row-start-1 aspect-[3/2] w-full self-center object-cover"
              />
            )
          )}
          <div className="col-start-1 row-start-1 flex items-end justify-between gap-4 self-end bg-gradient-to-t from-slate-900/85 to-transparent px-4 pt-16 pb-4 text-white md:px-6 md:pb-6">
            <div className="min-w-0 space-y-1">
              <p className="text-sm font-bold tracking-wider text-amber-200">
                {REGIONS[record.region]} · {diaryDate.format(new Date(record.visitedAt))}
              </p>
              <h1 className="text-2xl font-black md:text-4xl">
                {record.title || record.placeName}
              </h1>
              {record.title && <p className="text-gray-200">{record.placeName}</p>}
            </div>
            <div
              className="flex shrink-0 flex-col items-center gap-0.5 rounded-2xl bg-white px-3 py-2 text-gray-900"
              role="img"
              aria-label={`별점 ${record.rating}점`}
            >
              <Stars rating={record.rating} />
              <span className="text-xs text-gray-600">별점 {record.rating}</span>
            </div>
          </div>
        </div>
      </section>

      <article className="mx-auto max-w-3xl space-y-8 px-4 pt-6">
        <header className="flex flex-wrap items-center justify-between gap-3">
          {isMine ? <RecordBadges record={record} /> : <p className="text-sm">{record.nickname}</p>}
          <div className="flex flex-wrap items-start gap-2">
            {isMine && (
              <RecordActions
                record={record}
                onChanged={setChanged}
                onDeleted={onDeleted ?? (() => navigate('/mypage', { replace: true }))}
              />
            )}
            {/* 남이 볼 수 있는 추천 글일 때만(비공개·숨긴 앨범 주소는 남에게 404). 남의 글(Review)에는 isPublic이 없다 */}
            {record.isPublic !== false && !record.isHiddenByAdmin && (
              <ShareButton
                key={record.id}
                path={`/records/${record.id}`}
                title={`${record.title || record.placeName} · 발자국`}
              />
            )}
          </div>
        </header>

        {record.text && (
          <p className="text-lg leading-loose font-medium whitespace-pre-line text-gray-800 md:text-xl">
            {record.text}
          </p>
        )}

        {photos.length > 0 && (
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">사진</h2>
              <button
                type="button"
                onClick={() => openPhoto(0)}
                className="min-h-11 rounded-lg px-2 text-sm text-primary hover:underline"
              >
                {photos.length}장 크게 보기
              </button>
            </div>
            <ul className="grid grid-cols-2 gap-2 md:grid-cols-3">
              {record.images.slice(0, MAX_GRID).map((img, i) => (
                <li key={img.publicId}>
                  <button
                    type="button"
                    onClick={() => openPhoto(i)}
                    aria-label={`${record.placeName} 사진 ${i + 1} 크게 보기`}
                    className="block w-full overflow-hidden rounded-xl"
                  >
                    <img
                      src={thumbUrl(img.url, 400)}
                      alt=""
                      className="aspect-square w-full object-cover transition hover:scale-105"
                    />
                  </button>
                </li>
              ))}
            </ul>
            {/* <dialog>가 Esc 닫기·포커스 가두기를 해 준다. 바깥(어두운 곳)을 눌러도 닫힌다 */}
            <dialog
              ref={photoDialog}
              aria-label={`${record.placeName} 사진`}
              onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
              className="m-auto w-[min(900px,95vw)] rounded-2xl p-0 backdrop:bg-black/60"
            >
              <div className="flex items-center justify-between gap-2 border-b border-gray-200 px-3">
                <h2 className="truncate font-semibold">{record.placeName} 사진</h2>
                <button
                  type="button"
                  onClick={() => photoDialog.current.close()}
                  className="min-h-11 shrink-0 rounded-lg px-3 text-sm hover:bg-gray-100"
                >
                  닫기
                </button>
              </div>
              {photoOpen && (
                <PhotoViewer
                  key={photoOpen.n}
                  urls={photos}
                  alt={record.placeName}
                  start={photoOpen.start}
                />
              )}
            </dialog>
          </section>
        )}

        {(record.restaurants.length > 0 || record.stays.length > 0) && (
          <div className="grid gap-3 md:grid-cols-2">
            {record.restaurants.length > 0 && (
              <section className="space-y-2 rounded-2xl border border-gray-200 p-5">
                <h2 className="text-xs font-bold tracking-widest text-amber-700">먹은 곳</h2>
                <PlaceLinkList items={record.restaurants} region={record.region} />
              </section>
            )}
            {record.stays.length > 0 && (
              <section className="space-y-2 rounded-2xl border border-gray-200 p-5">
                <h2 className="text-xs font-bold tracking-widest text-primary">잔 곳</h2>
                <PlaceLinkList items={record.stays} region={record.region} />
              </section>
            )}
          </div>
        )}

        {isMine && record.expenses?.length > 0 && <ExpenseSummary record={record} />}

        {todo.length > 0 && (
          <section className="space-y-4 rounded-2xl bg-gray-50 p-5 md:p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">일기 채우기</h2>
              <span className="text-sm font-bold text-primary">
                {doneCount} / {fills.length}
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-gray-200">
              <div
                className="h-2 rounded-full bg-primary"
                style={{ width: `${(doneCount / fills.length) * 100}%` }}
              />
            </div>
            <ul className="grid gap-3 md:grid-cols-2">
              {todo.map((f) => (
                <li key={f.title}>
                  <Link
                    to={`/records/${record.id}/edit`}
                    className="flex min-h-11 items-center gap-3 rounded-xl border border-dashed border-primary/40 bg-white p-4 hover:bg-primary/5"
                  >
                    <span
                      className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-xl text-primary"
                      aria-hidden="true"
                    >
                      ＋
                    </span>
                    <span className="flex flex-col">
                      <strong className="text-gray-900">{f.title}</strong>
                      <span className="text-sm text-gray-600">{f.hint}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {record.placeId && (
          <section className="flex flex-col items-start justify-between gap-3 rounded-2xl bg-primary p-5 text-white md:flex-row md:items-center md:px-6">
            <div>
              <strong className="block">{record.placeName} 여행지 정보</strong>
              <span className="text-sm text-blue-100">
                근처 맛집·숙소와 예상 비용을 다시 볼 수 있어요
              </span>
            </div>
            <Link
              to={`/places/${record.placeId}`}
              className="inline-flex min-h-11 shrink-0 items-center rounded-xl bg-white px-4 font-bold text-primary"
            >
              여행지 보기
            </Link>
          </section>
        )}
      </article>
    </div>
  );
}
