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

// 지도·블로그 후기 링크는 새 탭 대신 크기를 조절할 수 있는 팝업 창으로 연다(네이버 지도는 우리 화면 안에 넣는 것을 막아 둠).
// Ctrl·Shift 클릭, 가운데 클릭, 팝업 차단이면 원래대로 새 탭
export function openPopup(event) {
  if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey) return;
  const { availWidth, availHeight, availLeft = 0, availTop = 0 } = window.screen;
  const width = Math.min(960, availWidth - 40);
  const height = Math.min(760, availHeight - 60);
  const left = Math.round(availLeft + (availWidth - width) / 2);
  const top = Math.round(availTop + (availHeight - height) / 2);
  const popup = window.open(
    event.currentTarget.href,
    'balJaGukMap',
    `popup=yes,width=${width},height=${height},left=${left},top=${top},resizable=yes,scrollbars=yes`,
  );
  if (!popup) return;
  event.preventDefault();
  popup.focus();
  try {
    popup.opener = null; // 열린 지도 페이지가 우리 창을 건드리지 못하게
  } catch {
    // 이미 열린 팝업(다른 사이트)을 다시 쓰면 접근이 막혀 오류가 난다. 주소는 이미 바뀌었으니 무시
  }
}

// 지도·블로그 후기 링크에 붙인다(이름은 처음 쓴 지도 링크에서 왔다)
export const mapPopup = { ...external, onClick: openPopup };
