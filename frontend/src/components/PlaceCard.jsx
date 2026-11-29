import { Link } from 'react-router';
import { REGIONS } from '../constants/codes.js';
import { thumbUrl } from '../utils/image.js';
import TagList from './TagList.jsx';

export default function PlaceCard({ place, query = '' }) {
  return (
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
  );
}
