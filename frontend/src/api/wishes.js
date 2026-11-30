import { MOCK, request } from './client.js';

// 찜(가고 싶어요). docs/api.md 5절(v5)
const mock = () => import('../mocks/wishes.js');
const path = (placeId) => `/api/wishes/${encodeURIComponent(placeId)}`;

export const getWishes = () =>
  MOCK ? mock().then((m) => m.getWishes()) : request('/api/wishes', { auth: true });

export const addWish = (placeId) =>
  MOCK
    ? mock().then((m) => m.addWish(placeId))
    : request(path(placeId), { method: 'PUT', auth: true });

export const removeWish = (placeId) =>
  MOCK
    ? mock().then((m) => m.removeWish(placeId))
    : request(path(placeId), { method: 'DELETE', auth: true });
