import VenueItem from './VenueItem.jsx';

export default function RestaurantList({ restaurants, region }) {
  if (!restaurants.length)
    return <p className="text-sm text-gray-500">근처 맛집 정보가 없습니다</p>;
  return (
    <ul className="space-y-3">
      {restaurants.map((r) => (
        <VenueItem key={r.id} venue={r} region={region} detail={r.menu} priceLabel="1인" />
      ))}
    </ul>
  );
}
