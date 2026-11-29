import { STAY_TYPES } from '../constants/codes.js';
import VenueItem from './VenueItem.jsx';

export default function StayList({ stays, region }) {
  if (!stays.length) return <p className="text-sm text-gray-500">근처 숙소 정보가 없습니다</p>;
  return (
    <ul className="space-y-3">
      {stays.map((s) => (
        <VenueItem
          key={s.id}
          venue={s}
          region={region}
          detail={STAY_TYPES[s.type]}
          priceLabel="1박"
        />
      ))}
    </ul>
  );
}
