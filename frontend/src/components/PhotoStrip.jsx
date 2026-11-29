// 사진 여러 장을 옆으로 넘겨 보는 목록. 사진을 자르거나 바꾸지 않는다(TourAPI 저작권 제3유형)
export default function PhotoStrip({ urls, alt, height = 'h-56 md:h-80' }) {
  const list = urls.filter(Boolean);
  if (!list.length) return null;
  return (
    <ul className="flex snap-x snap-mandatory gap-2 overflow-x-auto pb-2">
      {list.map((url, i) => (
        <li key={url} className="shrink-0 snap-start">
          <img
            src={url}
            alt={`${alt} 사진 ${i + 1}`}
            loading={i ? 'lazy' : 'eager'}
            className={`${height} w-auto max-w-[85vw] rounded-lg bg-gray-100 object-contain`}
          />
        </li>
      ))}
    </ul>
  );
}
