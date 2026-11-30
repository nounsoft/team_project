import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { errorMessage } from '../api/client.js';
import { getRecord } from '../api/records.js';
import ErrorMessage from '../components/ErrorMessage.jsx';
import Loading from '../components/Loading.jsx';
import PhotoStrip from '../components/PhotoStrip.jsx';
import ExpenseSummary from '../components/ExpenseSummary.jsx';
import PlaceLinkList from '../components/PlaceLinkList.jsx';
import RecordActions from '../components/RecordActions.jsx';
import RecordBadges from '../components/RecordBadges.jsx';
import { REGIONS } from '../constants/codes.js';
import { useApi } from '../hooks/useApi.js';
import { useAuth } from '../hooks/useAuth.js';
import { formatDate, stars } from '../utils/format.js';
import { thumbUrl } from '../utils/image.js';
import { useTitle } from '../hooks/useTitle.js';

export default function RecordDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isLoggedIn } = useAuth();
  const { loading, data, error, reload } = useApi(() => getRecord(id), [id, isLoggedIn]);
  useTitle(data && (data.record.title || data.record.placeName));
  // 공개 전환 직후 바뀐 앨범을 바로 보여준다(다시 불러오기 전까지)
  const [changed, setChanged] = useState(null);

  if (loading) return <Loading />;
  if (error) {
    return (
      <ErrorMessage
        message={errorMessage(error)}
        onRetry={error.code === 'NOT_FOUND' ? undefined : reload}
      />
    );
  }

  const record = changed?.id === id ? changed : data.record;
  const { isMine } = data;

  return (
    <article className="mx-auto max-w-3xl space-y-6">
      <header className="space-y-2">
        <p className="text-sm text-gray-500">
          {record.placeId ? (
            <Link to={`/places/${record.placeId}`} className="text-primary underline">
              {record.placeName}
            </Link>
          ) : (
            record.placeName
          )}{' '}
          · {REGIONS[record.region]} · {formatDate(record.visitedAt)} 방문
        </p>
        <h1 className="text-2xl font-bold">{record.title || record.placeName}</h1>
        <p className="text-accent" aria-label={`별점 ${record.rating}점`}>
          {stars(record.rating)}
        </p>
        {isMine ? <RecordBadges record={record} /> : <p className="text-sm">{record.nickname}</p>}
        {isMine && (
          <RecordActions
            record={record}
            onChanged={setChanged}
            onDeleted={() => navigate('/mypage', { replace: true })}
          />
        )}
      </header>

      <PhotoStrip
        urls={record.images.map((img) => thumbUrl(img.url, 1200))}
        alt={record.placeName}
      />

      {record.text && <p className="leading-relaxed whitespace-pre-line">{record.text}</p>}

      {record.restaurants.length > 0 && (
        <section className="space-y-2">
          <h2 className="font-semibold">다녀온 맛집</h2>
          <PlaceLinkList items={record.restaurants} region={record.region} />
        </section>
      )}
      {record.stays.length > 0 && (
        <section className="space-y-2">
          <h2 className="font-semibold">묵은 숙소</h2>
          <PlaceLinkList items={record.stays} region={record.region} />
        </section>
      )}
      {isMine && record.expenses?.length > 0 && <ExpenseSummary record={record} />}
    </article>
  );
}
