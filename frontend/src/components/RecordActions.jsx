import { useState } from 'react';
import { Link } from 'react-router';
import { errorMessage } from '../api/client.js';
import { deleteRecord, updateRecord } from '../api/records.js';

const button =
  'inline-flex min-h-11 items-center rounded-lg border border-gray-300 px-3 text-sm hover:bg-gray-50 disabled:opacity-50';

// 내 앨범의 수정·공개 전환·삭제(마이페이지와 앨범 보기 화면이 같이 쓴다)
export default function RecordActions({ record, onChanged, onDeleted }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function run(action, done) {
    setBusy(true);
    setError('');
    try {
      done(await action());
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  const togglePublic = () =>
    run(
      () => updateRecord(record.id, { isPublic: !record.isPublic }),
      (data) => onChanged(data.record),
    );

  const remove = () => {
    if (!window.confirm('이 앨범을 지울까요? 지우면 되돌릴 수 없습니다.')) return;
    run(() => deleteRecord(record.id), onDeleted);
  };

  return (
    <div className="space-y-1">
      <div className="flex flex-wrap gap-2">
        <Link to={`/records/${record.id}/edit`} className={button}>
          수정
        </Link>
        <button type="button" disabled={busy} onClick={togglePublic} className={button}>
          {record.isPublic ? '비공개로 바꾸기' : '공개하기(추천 글)'}
        </button>
        <button type="button" disabled={busy} onClick={remove} className={`${button} text-red-600`}>
          삭제
        </button>
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
