import { mapPopup, naverBlogUrl } from '../utils/links.js';

// 앨범의 주변 맛집·숙소. 주소를 안 적었으면 이름으로 블로그 검색 링크를 만든다. 여행지 화면처럼 팝업 창으로 연다
export default function PlaceLinkList({ items, region }) {
  if (!items.length) return null;
  return (
    <ul className="space-y-1">
      {items.map((item, i) => (
        <li key={`${item.name}-${i}`}>
          <a
            href={item.url ?? naverBlogUrl(item.name, region)}
            {...mapPopup}
            className="text-primary underline"
          >
            {item.name}
          </a>
          {!item.url && <span className="ml-1 text-xs text-gray-500">(블로그 검색)</span>}
        </li>
      ))}
    </ul>
  );
}
