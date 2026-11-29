import { useEffect } from 'react';

const SITE = '여행 가이드';

// 브라우저 탭 제목: "화면 이름 · 여행 가이드". 이름이 없으면(불러오는 중 등) 사이트 이름만
export function useTitle(name) {
  useEffect(() => {
    document.title = name ? `${name} · ${SITE}` : SITE;
  }, [name]);
}
