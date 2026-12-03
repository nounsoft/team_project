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

const tilts = ['-rotate-3', 'rotate-2 md:translate-y-3', '-rotate-1', 'rotate-1'];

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
  // 내 사진이 없으면 여행지 대표 사진을 표지로 쓴다(getPlace 실패는 표지만 비우고 넘어감)
  const needPlacePhoto = record && !record.images.length && record.placeId;
  const place = useApi(
    () => (needPlacePhoto ? getPlace(record.placeId) : Promise.resolve(null)),
    [needPlacePhoto ? record.placeId : null],
  );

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
    <div className={`bg-stone-100 ${recordId ? 'pb-8' : 'mx-[calc(50%-50vw)] -my-6 pb-12'}`}>
      <section className="relative flex min-h-56 items-end overflow-hidden bg-slate-700 md:min-h-80">
        {photos.length > 0 ? (
          <img src={photos[0]} alt="" className="absolute inset-0 size-full object-cover" />
        ) : (
          placeImage && (
            // TourAPI 사진은 자르지 않는다(저작권 제3유형 변경 금지)
            <img src={placeImage} alt="" className="absolute inset-0 size-full object-contain" />
          )
        )}
        <div className="relative w-full bg-slate-900/55 px-4 pt-5 pb-16 text-white md:pb-20">
          <div className="mx-auto max-w-3xl space-y-1">
            <p className="text-amber-200">
              {diaryDate.format(new Date(record.visitedAt))} · {REGIONS[record.region]}
            </p>
            <h1 className="text-3xl font-bold md:text-4xl">{record.title || record.placeName}</h1>
            {record.title && <p className="text-slate-200">{record.placeName}</p>}
          </div>
        </div>
      </section>

      <article className="relative mx-3 -mt-12 max-w-3xl space-y-8 rounded-md bg-white p-5 shadow-lg md:mx-auto md:p-12">
        <div
          className="absolute -top-8 right-4 flex size-24 -rotate-6 flex-col items-center justify-center rounded-full border-[3px] border-amber-600 bg-white text-amber-700 md:right-10 md:size-28"
          role="img"
          aria-label={`별점 ${record.rating}점`}
        >
          <span className="text-2xl font-bold">★ {record.rating}</span>
          <span className="text-xs font-bold">다녀왔어요</span>
        </div>

        <header className="space-y-3 pr-24">
          {isMine ? <RecordBadges record={record} /> : <p className="text-sm">{record.nickname}</p>}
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
        </header>

        {photos.length > 0 && (
          <section className="space-y-3">
            <ul className="flex flex-wrap justify-center gap-4 py-2 md:gap-6">
              {record.images.slice(0, tilts.length).map((img, i) => (
                <li key={img.publicId}>
                  <button
                    type="button"
                    onClick={() => openPhoto(i)}
                    aria-label={`${record.placeName} 사진 ${i + 1} 크게 보기`}
                    className={`block bg-white p-2 pb-6 shadow-md transition hover:-translate-y-1 ${tilts[i]}`}
                  >
                    <img
                      src={thumbUrl(img.url, 400)}
                      alt=""
                      className="size-28 object-cover md:size-48"
                    />
                  </button>
                </li>
              ))}
            </ul>
            <p className="text-center">
              <button
                type="button"
                onClick={() => openPhoto(0)}
                className="min-h-11 rounded-lg px-3 text-sm text-primary underline"
              >
                사진 {photos.length}장 크게 보기
              </button>
            </p>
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

        {record.text && (
          <p className="border-y border-dashed border-amber-200 py-4 text-lg leading-loose whitespace-pre-line">
            {record.text}
          </p>
        )}

        {(record.restaurants.length > 0 || record.stays.length > 0) && (
          <div className="grid gap-4 md:grid-cols-2">
            {record.restaurants.length > 0 && (
              <section className="-rotate-1 space-y-2 bg-amber-100 p-4">
                <h2 className="font-bold">먹은 곳</h2>
                <PlaceLinkList items={record.restaurants} region={record.region} />
              </section>
            )}
            {record.stays.length > 0 && (
              <section className="rotate-1 space-y-2 bg-blue-100 p-4">
                <h2 className="font-bold">잔 곳</h2>
                <PlaceLinkList items={record.stays} region={record.region} />
              </section>
            )}
          </div>
        )}

        {isMine && record.expenses?.length > 0 && <ExpenseSummary record={record} />}

        {todo.length > 0 && (
          <section className="space-y-3 border-t-2 border-dashed border-amber-200 pt-6">
            <div className="flex items-baseline justify-between">
              <h2 className="text-xl font-bold">일기 채우기</h2>
              <span className="text-sm text-stone-600">
                {doneCount} / {fills.length} 완성
              </span>
            </div>
            <div className="h-3 rounded-full bg-amber-100">
              <div
                className="h-3 rounded-full bg-amber-600"
                style={{ width: `${(doneCount / fills.length) * 100}%` }}
              />
            </div>
            <ul className="grid gap-3 pt-1 md:grid-cols-2">
              {todo.map((f) => (
                <li key={f.title}>
                  <Link
                    to={`/records/${record.id}/edit`}
                    className="flex min-h-24 flex-col gap-1 rounded-xl border-2 border-dashed border-amber-300 bg-amber-50 p-4 hover:bg-amber-100"
                  >
                    <strong className="text-lg text-amber-800">＋ {f.title}</strong>
                    <span className="text-sm text-stone-600">{f.hint}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {record.placeId && (
          <section className="flex flex-col items-start justify-between gap-3 rounded-xl bg-primary/5 p-5 md:flex-row md:items-center">
            <div>
              <strong className="block">{record.placeName} 여행지 정보</strong>
              <span className="text-sm text-gray-600">
                근처 맛집·숙소와 예상 비용을 다시 볼 수 있어요
              </span>
            </div>
            <Link
              to={`/places/${record.placeId}`}
              className="inline-flex min-h-11 items-center rounded-lg bg-white px-4 font-semibold text-primary"
            >
              여행지 보기
            </Link>
          </section>
        )}
      </article>
    </div>
  );
}
