import { MOCK, request } from './client.js';

// 함수 이름은 docs/api.md 4절 "프론트 함수" 열 그대로
const mock = () => import('../mocks/admin.js');
const call = (name, path, options) =>
  MOCK ? mock().then((m) => m[name](options)) : request(path, { ...options, auth: true });
const id = encodeURIComponent;

export const getAdminPlaces = () => call('getAdminPlaces', '/api/admin/places');
export const createAdminPlace = (body) =>
  call('createAdminPlace', '/api/admin/places', { method: 'POST', body });
export const updateAdminPlace = (placeId, body) =>
  call('updateAdminPlace', `/api/admin/places/${id(placeId)}`, { method: 'PUT', body, placeId });

export const getAdminRestaurants = () => call('getAdminRestaurants', '/api/admin/restaurants');
export const createAdminRestaurant = (body) =>
  call('createAdminRestaurant', '/api/admin/restaurants', { method: 'POST', body });
export const updateAdminRestaurant = (restaurantId, body) =>
  call('updateAdminRestaurant', `/api/admin/restaurants/${id(restaurantId)}`, {
    method: 'PUT',
    body,
    restaurantId,
  });

export const getAdminStays = () => call('getAdminStays', '/api/admin/stays');
export const createAdminStay = (body) =>
  call('createAdminStay', '/api/admin/stays', { method: 'POST', body });
export const updateAdminStay = (stayId, body) =>
  call('updateAdminStay', `/api/admin/stays/${id(stayId)}`, { method: 'PUT', body, stayId });

export const getAdminBlogLinks = (params) =>
  call('getAdminBlogLinks', '/api/admin/blog-links', { query: params });
export const createAdminBlogLink = (body) =>
  call('createAdminBlogLink', '/api/admin/blog-links', { method: 'POST', body });
export const deleteAdminBlogLink = (linkId) =>
  call('deleteAdminBlogLink', `/api/admin/blog-links/${id(linkId)}`, {
    method: 'DELETE',
    linkId,
  });

export const getAdminRecords = (params) =>
  call('getAdminRecords', '/api/admin/records', { query: params });
export const updateAdminRecord = (recordId, body) =>
  call('updateAdminRecord', `/api/admin/records/${id(recordId)}`, {
    method: 'PATCH',
    body,
    recordId,
  });

export const getAdminUsers = () => call('getAdminUsers', '/api/admin/users');
export const updateAdminUser = (userId, body) =>
  call('updateAdminUser', `/api/admin/users/${id(userId)}`, { method: 'PATCH', body, userId });
