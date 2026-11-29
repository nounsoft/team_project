import { REGIONS } from '../constants/codes.js';

const keyword = (name, region) => encodeURIComponent(`${REGIONS[region] ?? ''} ${name}`.trim());

export const telUrl = (tel) => (tel ? `tel:${tel.replace(/[^0-9-]/g, '')}` : null);
export const naverMapUrl = (name, region) =>
  `https://map.naver.com/p/search/${keyword(name, region)}`;
export const kakaoMapUrl = (name, region) => `https://map.kakao.com/?q=${keyword(name, region)}`;
export const naverBlogUrl = (name, region) =>
  `https://search.naver.com/search.naver?where=blog&query=${keyword(name, region)}`;

// 새 탭으로 여는 바깥 링크에 공통으로 붙이는 속성
export const external = { target: '_blank', rel: 'noopener noreferrer' };
