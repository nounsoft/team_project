import { getPlace } from '../api/places.js';
import { EXPENSE_CATEGORIES } from '../constants/codes.js';
import { useApi } from '../hooks/useApi.js';
import { formatEstimate, formatRange, formatWon } from '../utils/format.js';

// 내 앨범의 여행 경비(schema v8 expenses) + 우리 여행지면 사이트의 예상 비용과 나란히
export default function ExpenseSummary({ record }) {
  const { data } = useApi(
    () => (record.placeId ? getPlace(record.placeId) : Promise.resolve(null)),
    [record.placeId],
  );
  const byCategory = Object.keys(EXPENSE_CATEGORIES)
    .filter((c) => record.expenses.some((e) => e.category === c)) // 0원(무료)도 적었으면 보여 준다
    .map((c) => [
      c,
      record.expenses.filter((e) => e.category === c).reduce((sum, e) => sum + e.amount, 0),
    ]);
  const total = record.expenses.reduce((sum, e) => sum + e.amount, 0);
  const cost = data?.cost;

  return (
    <section className="space-y-2">
      <h2 className="font-semibold">여행 경비</h2>
      <div className="space-y-2 rounded-xl bg-gray-50 p-4">
        <ul className="grid grid-cols-[minmax(0,1fr)_auto] gap-y-1 text-sm">
          {byCategory.map(([c, sum]) => (
            <li key={c} className="contents">
              <span className="text-gray-600">{EXPENSE_CATEGORIES[c]}</span>
              <span className="text-right tabular-nums">{formatWon(sum)}</span>
            </li>
          ))}
        </ul>
        <p className="flex justify-between border-t border-gray-200 pt-2 font-semibold">
          <span>합계</span>
          <span className="tabular-nums">{formatWon(total)}</span>
        </p>
        {cost && (
          <p className="text-xs text-gray-500">
            사이트 예상: 1인{' '}
            {formatEstimate(
              cost.perPerson,
              cost.missing.some((m) => m !== 'stay'),
            )}
            {cost.stay && ` + 숙소 1박 ${formatRange(cost.stay)}`} (교통비 제외)
          </p>
        )}
      </div>
    </section>
  );
}
