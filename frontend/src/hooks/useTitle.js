import { useEffect } from 'react';

const SITE = '발자국';

// 브라우저 탭 제목: "화면 이름 · 발자국". 이름이 없으면(불러오는 중 등) 사이트 이름만
export function useTitle(name) {
  useEffect(() => {
    document.title = name ? `${name} · ${SITE}` : SITE;
  }, [name]);
}
