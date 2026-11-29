import { useState } from 'react';
import { getAdminUsers, updateAdminUser } from '../../api/admin.js';
import { errorMessage } from '../../api/client.js';
import { AGE_GROUPS, ROLES } from '../../constants/codes.js';
import { useApi } from '../../hooks/useApi.js';
import { formatDate } from '../../utils/format.js';
import ErrorMessage from '../ErrorMessage.jsx';
import Loading from '../Loading.jsx';
import { button, row } from './ui.js';

export default function UsersTab() {
  const { loading, data, error, reload } = useApi(getAdminUsers, []);
  const [message, setMessage] = useState('');

  async function toggle(user) {
    setMessage('');
    try {
      await updateAdminUser(user.id, { isBlocked: !user.isBlocked });
      reload();
    } catch (e) {
      setMessage(errorMessage(e));
    }
  }

  if (loading) return <Loading />;
  if (error) return <ErrorMessage message={errorMessage(error)} onRetry={reload} />;
  return (
    <div className="space-y-2">
      {message && <p className="text-sm text-red-600">{message}</p>}
      <ul className="space-y-2">
        {data.items.map((u) => (
          <li key={u.id} className={`${row} ${u.isBlocked ? 'opacity-70' : ''}`}>
            <div className="min-w-0 flex-1">
              <p className="font-semibold">
                {u.nickname}
                {u.role === 'admin' && (
                  <span className="ml-2 text-xs text-primary">{ROLES.admin}</span>
                )}
                {u.isBlocked && <span className="ml-2 text-xs text-red-600">차단됨</span>}
              </p>
              <p className="truncate text-xs text-gray-500">
                {u.email} · {AGE_GROUPS[u.ageGroup]} · {formatDate(u.createdAt)} 가입
              </p>
            </div>
            <button type="button" onClick={() => toggle(u)} className={button}>
              {u.isBlocked ? '차단 풀기' : '차단'}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
