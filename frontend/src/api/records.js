import { ApiError, MOCK, request } from './client.js';

const mock = () => import('../mocks/records.js');
const path = (id) => `/api/records/${encodeURIComponent(id)}`;

export const getMyRecords = () =>
  MOCK ? mock().then((m) => m.getMyRecords()) : request('/api/records/me', { auth: true });

export const getStories = (params) =>
  MOCK
    ? mock().then((m) => m.getStories(params))
    : request('/api/records/public', { query: params });

export const getRecord = (id) => (MOCK ? mock().then((m) => m.getRecord(id)) : request(path(id)));

export const createRecord = (body) =>
  MOCK
    ? mock().then((m) => m.createRecord(body))
    : request('/api/records', { method: 'POST', body, auth: true });

export const updateRecord = (id, body) =>
  MOCK
    ? mock().then((m) => m.updateRecord(id, body))
    : request(path(id), { method: 'PUT', body, auth: true });

export const deleteRecord = (id) =>
  MOCK
    ? mock().then((m) => m.deleteRecord(id))
    : request(path(id), { method: 'DELETE', auth: true });

export const getUploadSignature = () =>
  MOCK
    ? mock().then((m) => m.getUploadSignature())
    : request('/api/uploads/signature', { method: 'POST', auth: true });

// 사진은 우리 서버를 거치지 않고 Cloudinary에 바로 올린다(서명은 서버가 줌)
export async function uploadImage(blob, signature) {
  if (MOCK) return mock().then((m) => m.uploadImage(blob, signature));
  const form = new FormData();
  form.append('file', blob);
  form.append('api_key', signature.apiKey);
  form.append('timestamp', signature.timestamp);
  form.append('signature', signature.signature);
  form.append('folder', signature.folder);
  form.append('allowed_formats', signature.allowedFormats);

  let res;
  try {
    res = await fetch(`https://api.cloudinary.com/v1_1/${signature.cloudName}/image/upload`, {
      method: 'POST',
      body: form,
    });
  } catch {
    throw new ApiError(0, 'NETWORK_ERROR', '사진을 올릴 수 없습니다');
  }
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.secure_url) {
    throw new ApiError(res.status, 'SERVER_ERROR', '사진을 올리지 못했습니다. 다시 시도해 주세요');
  }
  return { url: json.secure_url, publicId: json.public_id };
}
