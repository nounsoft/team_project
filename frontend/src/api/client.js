// 서버 호출은 모두 이 파일의 request()를 거친다(frontend/AGENTS.md 5절)
export const MOCK = import.meta.env.VITE_USE_MOCK === 'true';
export const TOKEN_KEY = 'travelGuide.token';

export class ApiError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function errorMessage(error) {
  if (error?.code === 'NETWORK_ERROR')
    return '서버에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요';
  return error?.message || '잠시 후 다시 시도해 주세요';
}

export async function request(path, { method = 'GET', query, body, auth = false } = {}) {
  const token = localStorage.getItem(TOKEN_KEY);
  if (auth && !token) throw new ApiError(401, 'UNAUTHORIZED', '로그인이 필요합니다');

  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== null && value !== '') params.set(key, value);
  }
  const qs = params.toString();
  const headers = {};
  // 로그인 "선택" API에서도 가본 곳이 반영되도록 토큰이 있으면 항상 보낸다
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  let res;
  try {
    res = await fetch(`${import.meta.env.VITE_API_URL}${path}${qs ? `?${qs}` : ''}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, 'NETWORK_ERROR', '서버에 연결할 수 없습니다');
  }

  const json = await res.json().catch(() => null);
  if (!res.ok || !json || json.error) {
    const { code = 'SERVER_ERROR', message = '잠시 후 다시 시도해 주세요' } = json?.error ?? {};
    if (code === 'UNAUTHORIZED') logoutEverywhere();
    throw new ApiError(res.status, code, message);
  }
  return json.data;
}

export function logoutEverywhere() {
  localStorage.removeItem(TOKEN_KEY);
  window.dispatchEvent(new Event('auth:logout'));
}
