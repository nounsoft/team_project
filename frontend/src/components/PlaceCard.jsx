import { Link } from 'react-router';
import { REGIONS } from '../constants/codes.js';
import { thumbUrl } from '../utils/image.js';
import TagList from './TagList.jsx';
import WishButton from './WishButton.jsx';

export default function PlaceCard({ place, query = '', onWishChange }) {
  // 링크 안에 버튼을 넣지 않도록 하트는 바깥에서 사진 위로 겹친다
  return (
    <div className="relative">
      <Link
        to={`/places/${place.id}${query ? `?${query}` : ''}`}
        className="block overflow-hidden rounded-xl border border-gray-200 bg-white hover:shadow-md"
      >
        <div className="relative aspect-[4/3] bg-gray-100">
          <img
            src={thumbUrl(place.image)}
            alt={place.name}
            loading="lazy"
            className="size-full object-contain"
          />
          {place.visited && (
            <span className="absolute top-2 left-2 rounded-full bg-gray-900/75 px-2 py-0.5 text-xs text-white">
              가본 곳
            </span>
          )}
        </div>
        <div className="space-y-2 p-3">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="font-semibold">{place.name}</h3>
            <span className="shrink-0 text-xs text-gray-500">
              {REGIONS[place.region]}
              {place.distanceKm != null && ` · ${place.distanceKm}km`}
            </span>
          </div>
          <p className="text-sm text-gray-600">{place.summary}</p>
          <TagList ages={place.ages} purposes={place.purposes} companions={place.companions} />
        </div>
      </Link>
      <div className="absolute top-2 right-2">
        <WishButton compact placeId={place.id} wished={place.wished} onChange={onWishChange} />
      </div>
    </div>
  );
}
