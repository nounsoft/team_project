import { useState } from 'react';
import { formatWon } from '../utils/format.js';
import { thumbUrl } from '../utils/image.js';
import { external, mapPopup, naverBlogUrl, naverMapUrl, telUrl } from '../utils/links.js';
import PhotoStrip from './PhotoStrip.jsx';

const button =
  'inline-flex min-h-11 items-center rounded-lg border border-gray-300 px-3 text-sm hover:bg-gray-50';

// 맛집·숙소 한 곳(RestaurantList·StayList가 같이 쓴다)
export default function VenueItem({ venue, region, detail, priceLabel }) {
  const [open, setOpen] = useState(false);
  const photos = [venue.image, ...(venue.images ?? [])].filter(Boolean);
  const price =
    venue.priceMin == null && venue.priceMax == null
      ? '가격 정보 없음'
      : `${priceLabel} ${formatWon(venue.priceMin ?? venue.priceMax)}${
          venue.priceMax != null && venue.priceMax !== venue.priceMin
            ? ` ~ ${formatWon(venue.priceMax)}`
            : ''
        }`;
  const tel = telUrl(venue.tel);

  return (
    <li className="rounded-xl border border-gray-200 bg-white p-3">
      <div className="flex gap-3">
        <img
          src={thumbUrl(venue.image, 160)}
          alt={venue.name}
          loading="lazy"
          className="size-20 shrink-0 rounded-lg bg-gray-100 object-contain"
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-2">
            <h4 className="font-semibold">{venue.name}</h4>
            <span className="shrink-0 text-xs text-gray-500">{venue.distanceKm}km</span>
          </div>
          {detail && <p className="text-sm text-gray-600">{detail}</p>}
          <p className="text-sm text-gray-600">{price}</p>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {tel && (
          <a href={tel} className={button}>
            전화
          </a>
        )}
        <a href={naverMapUrl(venue.name, region)} {...mapPopup} className={button}>
          예약·길찾기
        </a>
        <a href={naverBlogUrl(venue.name, region)} {...external} className={button}>
          블로그 후기 검색
        </a>
        {photos.length > 1 && (
          <button type="button" onClick={() => setOpen(!open)} className={button}>
            {open ? '사진 닫기' : `사진 ${photos.length}장`}
          </button>
        )}
      </div>

      {open && (
        <div className="mt-3">
          <PhotoStrip urls={photos} alt={venue.name} height="h-40" />
        </div>
      )}

      {venue.blogLinks?.length > 0 && (
        <ul className="mt-3 space-y-1 text-sm">
          {venue.blogLinks.map((link) => (
            <li key={link.id}>
              <a href={link.url} {...external} className="text-primary underline">
                {link.title}
              </a>
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}
