import { MOCK, request } from './client.js';

const mock = () => import('../mocks/places.js');

export const getRecommendations = (params) =>
  MOCK
    ? mock().then((m) => m.getRecommendations(params))
    : request('/api/places/recommend', { query: params });

export const searchPlaces = (params) =>
  MOCK
    ? mock().then((m) => m.searchPlaces(params))
    : request('/api/places/search', { query: params });

export const getPlace = (id) =>
  MOCK ? mock().then((m) => m.getPlace(id)) : request(`/api/places/${encodeURIComponent(id)}`);
