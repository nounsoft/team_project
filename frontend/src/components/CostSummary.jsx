import { formatEstimate, formatRange } from '../utils/format.js';

export default function CostSummary({ cost }) {
  const missing = [
    cost.missing.includes('fee') && '입장료',
    cost.missing.includes('food') && '식사',
  ].filter(Boolean);
  return (
    <div className="space-y-1 rounded-xl bg-gray-50 p-4">
      <p className="font-semibold">
        1인 {formatEstimate(cost.perPerson, missing.length > 0)}{' '}
        <span className="text-sm font-normal text-gray-500">(입장료 + 식사 3끼)</span>
      </p>
      {cost.stay ? (
        <p className="font-semibold">
          숙소 1박 {formatRange(cost.stay)}{' '}
          <span className="text-sm font-normal text-gray-500">(객실 요금)</span>
        </p>
      ) : (
        <p className="text-gray-600">숙소 가격 정보 없음</p>
      )}
      {missing.length > 0 && (
        <p className="text-sm text-amber-700">{missing.join('·')} 가격 정보가 없어 제외했습니다</p>
      )}
      <p className="text-xs text-gray-500">
        교통비 제외{cost.priceDate && ` · ${cost.priceDate} 기준`}
      </p>
    </div>
  );
}
