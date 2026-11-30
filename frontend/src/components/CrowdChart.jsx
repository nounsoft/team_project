// 혼잡도 예측(api.md v5 crowd: 오늘부터 7일, rate 0~100). 막대 길이 = 붐비는 정도
const WEEK = ['일', '월', '화', '수', '목', '금', '토'];

function level(rate) {
  if (rate >= 70) return { text: '붐빔', bar: 'bg-accent' };
  if (rate >= 40) return { text: '보통', bar: 'bg-primary' };
  return { text: '여유', bar: 'bg-primary/40' };
}

function dayLabel(date) {
  const [y, m, d] = date.split('-').map(Number);
  return `${m}/${d}(${WEEK[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]})`;
}

export default function CrowdChart({ crowd }) {
  return (
    <div className="space-y-2 rounded-xl border border-gray-200 bg-white p-4">
      <ul className="space-y-1.5">
        {crowd.map(({ date, rate }) => {
          const l = level(rate);
          return (
            <li
              key={date}
              className="grid grid-cols-[4.5rem_minmax(0,1fr)_2.5rem] items-center gap-2 text-sm"
            >
              <span className="whitespace-nowrap text-gray-600 tabular-nums">{dayLabel(date)}</span>
              <span className="h-3 overflow-hidden rounded-full bg-gray-100">
                <span
                  className={`block h-full rounded-full ${l.bar}`}
                  style={{ width: `${Math.max(4, Math.min(100, rate))}%` }}
                />
              </span>
              <span className="text-right text-gray-700">{l.text}</span>
            </li>
          );
        })}
      </ul>
      <p className="text-xs text-gray-500">
        한국관광공사 관광지 집중률 예측 기준 · 날씨·행사에 따라 달라질 수 있어요
      </p>
    </div>
  );
}
