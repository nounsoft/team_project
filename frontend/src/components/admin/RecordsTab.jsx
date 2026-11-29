import { useState } from 'react';
import { Link } from 'react-router';
import { getAdminRecords, updateAdminRecord, updateAdminUser } from '../../api/admin.js';
import { errorMessage } from '../../api/client.js';
import { REGIONS } from '../../constants/codes.js';
import { useApi } from '../../hooks/useApi.js';
import { formatDate } from '../../utils/format.js';
import ErrorMessage from '../ErrorMessage.jsx';
import Loading from '../Loading.jsx';
import { button, input } from './ui.js';

function RecordRow({ record, onDone }) {
  const [placeId, setPlaceId] = useState('');
  const [message, setMessage] = useState('');

  async function run(action) {
    setMessage('');
    try {
      await action();
      onDone();
    } catch (e) {
      setMessage(errorMessage(e));
    }
  }

  const { user } = record;
  return (
    <li
      className={`space-y-2 rounded-xl border border-gray-200 bg-white p-3 ${record.isHiddenByAdmin ? 'opacity-70' : ''}`}
    >
      <div>
        <Link to={`/records/${record.id}`} className="font-semibold underline">
          {record.title || record.placeName}
        </Link>
        {record.isHiddenByAdmin && <span className="ml-2 text-xs text-red-600">숨김</span>}
        <p className="text-xs text-gray-500">
          {record.placeName} · {REGIONS[record.region]} · {user.nickname}
          {user.isBlocked && ' (차단됨)'} · {formatDate(record.createdAt)}
          {!record.placeId && ' · 직접 입력 여행지'}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() =>
            run(() => updateAdminRecord(record.id, { isHiddenByAdmin: !record.isHiddenByAdmin }))
          }
          className={button}
        >
          {record.isHiddenByAdmin ? '다시 보이기' : '숨기기'}
        </button>
        <button
          type="button"
          onClick={() => run(() => updateAdminUser(user.id, { isBlocked: !user.isBlocked }))}
          className={button}
        >
          {user.isBlocked ? '작성자 차단 풀기' : '작성자 차단'}
        </button>
      </div>
      {!record.placeId && (
        <div className="flex gap-2">
          <input
            value={placeId}
            onChange={(e) => setPlaceId(e.target.value)}
            placeholder="연결할 여행지 id"
            aria-label="연결할 여행지 id"
            className={input}
          />
          <button
            type="button"
            disabled={!placeId.trim()}
            onClick={() => run(() => updateAdminRecord(record.id, { placeId: placeId.trim() }))}
            className={button}
          >
            여행지에 연결
          </button>
        </div>
      )}
      {message && <p className="text-sm text-red-600">{message}</p>}
    </li>
  );
}

export default function RecordsTab() {
  const [hiddenOnly, setHiddenOnly] = useState(false);
  const [page, setPage] = useState(1);
  const { loading, data, error, reload } = useApi(
    () => getAdminRecords({ hidden: hiddenOnly ? 'true' : undefined, page }),
    [hiddenOnly, page],
  );

  return (
    <div className="space-y-4">
      <label className="flex min-h-11 items-center gap-2">
        <input
          type="checkbox"
          checked={hiddenOnly}
          onChange={(e) => {
            setHiddenOnly(e.target.checked);
            setPage(1);
          }}
          className="size-5"
        />
        숨긴 글만 보기
      </label>
      {loading && <Loading />}
      {error && <ErrorMessage message={errorMessage(error)} onRetry={reload} />}
      {data?.items.length === 0 && <p className="text-sm text-gray-500">추천 글이 없습니다</p>}
      <ul className="space-y-2">
        {data?.items.map((r) => (
          <RecordRow key={r.id} record={r} onDone={reload} />
        ))}
      </ul>
      {data && (page > 1 || data.hasMore) && (
        <div className="flex justify-center gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage(page - 1)}
            className={button}
          >
            이전
          </button>
          <button
            type="button"
            disabled={!data.hasMore}
            onClick={() => setPage(page + 1)}
            className={button}
          >
            다음
          </button>
        </div>
      )}
    </div>
  );
}
