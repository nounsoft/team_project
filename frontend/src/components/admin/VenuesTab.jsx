import { useState } from 'react';
import { Link } from 'react-router';
import * as api from '../../api/admin.js';
import { errorMessage } from '../../api/client.js';
import { REGIONS, SOURCES } from '../../constants/codes.js';
import { useApi } from '../../hooks/useApi.js';
import ErrorMessage from '../ErrorMessage.jsx';
import Loading from '../Loading.jsx';
import { button, input, primary, row } from './ui.js';
import VenueForm from './VenueForm.jsx';

const KINDS = {
  places: {
    label: '여행지',
    list: api.getAdminPlaces,
    create: api.createAdminPlace,
    update: api.updateAdminPlace,
  },
  restaurants: {
    label: '맛집',
    list: api.getAdminRestaurants,
    create: api.createAdminRestaurant,
    update: api.updateAdminRestaurant,
  },
  stays: {
    label: '숙소',
    list: api.getAdminStays,
    create: api.createAdminStay,
    update: api.updateAdminStay,
  },
};

export default function VenuesTab() {
  const [kind, setKind] = useState('places');
  const [filter, setFilter] = useState('');
  const [editing, setEditing] = useState(null); // null | 'new' | 항목
  const [error, setError] = useState('');
  const { list, create, update, label } = KINDS[kind];
  const { loading, data, error: loadError, reload } = useApi(list, [kind]);

  async function save(body) {
    // 실패하면 VenueForm이 오류 문구를 보여준다
    if (editing === 'new') await create(body);
    else await update(editing.id, body);
    setEditing(null);
    reload();
  }

  async function toggleHidden(item) {
    setError('');
    try {
      await update(item.id, { isHidden: !item.isHidden });
      reload();
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  const text = filter.trim();
  const items = (data?.items ?? []).filter(
    (x) => !text || x.name.includes(text) || x.id.includes(text),
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 md:flex-row">
        <select
          value={kind}
          onChange={(e) => {
            setKind(e.target.value);
            setEditing(null);
          }}
          aria-label="종류"
          className={`${input} md:w-40`}
        >
          {Object.entries(KINDS).map(([k, v]) => (
            <option key={k} value={k}>
              {v.label}
            </option>
          ))}
        </select>
        <input
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="이름 또는 id로 찾기"
          className={input}
        />
        <button type="button" onClick={() => setEditing('new')} className={primary}>
          {label} 추가
        </button>
      </div>

      {editing && (
        <VenueForm
          key={editing === 'new' ? `new-${kind}` : editing.id}
          kind={kind}
          item={editing === 'new' ? null : editing}
          onSave={save}
          onCancel={() => setEditing(null)}
        />
      )}
      {error && <p className="text-sm text-red-600">{error}</p>}
      {loading && <Loading />}
      {loadError && <ErrorMessage message={errorMessage(loadError)} onRetry={reload} />}
      {data && (
        <>
          <p className="text-sm text-gray-500">{items.length}곳 (숨긴 것 포함)</p>
          <ul className="space-y-2">
            {items.map((item) => (
              <li key={item.id} className={`${row} ${item.isHidden ? 'opacity-60' : ''}`}>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">
                    {kind === 'places' && !item.isHidden ? (
                      <Link to={`/places/${item.id}`} className="underline">
                        {item.name}
                      </Link>
                    ) : (
                      item.name
                    )}
                    {item.isHidden && <span className="ml-2 text-xs text-red-600">숨김</span>}
                  </p>
                  <p className="truncate text-xs text-gray-500">
                    {item.id}
                    {item.region && ` · ${REGIONS[item.region]}`} ·{' '}
                    {SOURCES[item.source] ?? item.source}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button type="button" onClick={() => setEditing(item)} className={button}>
                    수정
                  </button>
                  <button type="button" onClick={() => toggleHidden(item)} className={button}>
                    {item.isHidden ? '보이기' : '숨기기'}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
