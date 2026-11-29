import { Link } from 'react-router';
import { REGIONS } from '../constants/codes.js';
import { formatDate, stars } from '../utils/format.js';
import { thumbUrl } from '../utils/image.js';

// 추천 글(공개 앨범) 카드 목록
export default function ReviewList({ reviews, empty = '아직 추천 글이 없습니다' }) {
  if (!reviews.length) return <p className="py-6 text-center text-sm text-gray-500">{empty}</p>;
  return (
    <ul className="grid gap-3 md:grid-cols-2">
      {reviews.map((r) => (
        <li key={r.id}>
          <Link
            to={`/records/${r.id}`}
            className="flex h-full gap-3 rounded-xl border border-gray-200 bg-white p-3 hover:shadow-md"
          >
            {r.images.length > 0 && (
              <img
                src={thumbUrl(r.images[0].url, 200)}
                alt={r.title || r.placeName}
                loading="lazy"
                className="size-24 shrink-0 rounded-lg bg-gray-100 object-cover"
              />
            )}
            <div className="min-w-0 flex-1 space-y-1">
              <h3 className="truncate font-semibold">{r.title || r.placeName}</h3>
              <p className="text-xs text-gray-500">
                {r.placeName} · {REGIONS[r.region]} · {formatDate(r.visitedAt)}
              </p>
              <p className="text-sm text-accent" aria-label={`별점 ${r.rating}점`}>
                {stars(r.rating)}
              </p>
              {r.text && <p className="line-clamp-2 text-sm text-gray-700">{r.text}</p>}
              <p className="text-xs text-gray-500">{r.nickname}</p>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
