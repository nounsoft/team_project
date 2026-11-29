import { useState } from 'react';
import {
  createAdminBlogLink,
  deleteAdminBlogLink,
  getAdminBlogLinks,
  getAdminRestaurants,
  getAdminStays,
} from '../../api/admin.js';
import { errorMessage } from '../../api/client.js';
import { LINK_TARGETS } from '../../constants/codes.js';
import { useApi } from '../../hooks/useApi.js';
import { formatDate } from '../../utils/format.js';
import { external } from '../../utils/links.js';
import ErrorMessage from '../ErrorMessage.jsx';
import Loading from '../Loading.jsx';
import { button, input, primary, row } from './ui.js';

function Links({ targetType, targetId }) {
  const { loading, data, error, reload } = useApi(
    () => getAdminBlogLinks({ targetType, targetId }),
    [targetType, targetId],
  );
  const [form, setForm] = useState({ url: '', title: '' });
  const [message, setMessage] = useState('');

  async function add(event) {
    event.preventDefault();
    const url = form.url.trim();
    const title = form.title.trim();
    if (!url.startsWith('https://') || url.length > 500) {
      return setMessage('주소는 https://로 시작하는 500자 이하여야 합니다');
    }
    if (!title || title.length > 100) return setMessage('제목은 1~100자입니다');
    try {
      await createAdminBlogLink({ targetType, targetId, url, title });
      setForm({ url: '', title: '' });
      setMessage('');
      reload();
    } catch (e) {
      setMessage(errorMessage(e));
    }
  }

  async function remove(id) {
    try {
      await deleteAdminBlogLink(id);
      reload();
    } catch (e) {
      setMessage(errorMessage(e));
    }
  }

  return (
    <div className="space-y-3">
      <form onSubmit={add} className="flex flex-col gap-2 md:flex-row" noValidate>
        <input
          value={form.url}
          onChange={(e) => setForm({ ...form, url: e.target.value })}
          placeholder="https:// 블로그 글 주소"
          inputMode="url"
          className={input}
        />
        <input
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
          placeholder="글 제목"
          maxLength={100}
          className={input}
        />
        <button type="submit" className={primary}>
          연결
        </button>
      </form>
      {message && <p className="text-sm text-red-600">{message}</p>}
      {loading && <Loading />}
      {error && <ErrorMessage message={errorMessage(error)} onRetry={reload} />}
      {data?.items.length === 0 && <p className="text-sm text-gray-500">연결한 글이 없습니다</p>}
      <ul className="space-y-2">
        {data?.items.map((link) => (
          <li key={link.id} className={row}>
            <div className="min-w-0 flex-1">
              <a href={link.url} {...external} className="text-primary underline">
                {link.title}
              </a>
              <p className="truncate text-xs text-gray-500">
                {link.url} · {formatDate(link.createdAt)}
              </p>
            </div>
            <button type="button" onClick={() => remove(link.id)} className={button}>
              삭제
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

// 맛집·숙소를 골라 관리자가 고른 블로그 글을 붙인다(상세 화면에 최신 3개)
export default function LinksTab() {
  const [targetType, setTargetType] = useState('restaurant');
  const [filter, setFilter] = useState('');
  const [targetId, setTargetId] = useState('');
  const { loading, data, error, reload } = useApi(
    targetType === 'stay' ? getAdminStays : getAdminRestaurants,
    [targetType],
  );

  const text = filter.trim();
  const matches = (data?.items ?? [])
    .filter((x) => !text || x.name.includes(text) || x.id.includes(text))
    .slice(0, 50);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 md:flex-row">
        <select
          value={targetType}
          onChange={(e) => {
            setTargetType(e.target.value);
            setTargetId('');
          }}
          aria-label="대상 종류"
          className={`${input} md:w-32`}
        >
          {Object.entries(LINK_TARGETS).map(([code, label]) => (
            <option key={code} value={code}>
              {label}
            </option>
          ))}
        </select>
        <input
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="이름 또는 id로 찾기"
          className={input}
        />
        <select
          value={targetId}
          onChange={(e) => setTargetId(e.target.value)}
          aria-label="대상"
          className={input}
        >
          <option value="">
            {LINK_TARGETS[targetType]} 고르기 ({matches.length})
          </option>
          {matches.map((x) => (
            <option key={x.id} value={x.id}>
              {x.name} ({x.id})
            </option>
          ))}
        </select>
      </div>
      {loading && <Loading />}
      {error && <ErrorMessage message={errorMessage(error)} onRetry={reload} />}
      {targetId && (
        <Links key={`${targetType}-${targetId}`} targetType={targetType} targetId={targetId} />
      )}
    </div>
  );
}
