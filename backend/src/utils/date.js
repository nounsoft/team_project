/** 한국 시간 기준 오늘 날짜 "YYYY-MM-DD" */
export const todayKst = () =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(new Date());

export const fromDateString = (s) => new Date(`${s}T00:00:00.000Z`);

export const toDateString = (d) => d.toISOString().slice(0, 10);

/** "YYYY-MM-DD"에 n일을 더한 날짜(달력 계산만, 시간대 영향 없음) */
export const addDays = (s, n) => toDateString(new Date(fromDateString(s).getTime() + n * 86400000));

/** 혼잡도 예측 중 오늘~오늘+6일만 날짜순 최대 7개(api.md v5) */
export function upcomingCrowd(crowd, today = todayKst()) {
  const end = addDays(today, 6);
  return (crowd ?? [])
    .filter((c) => c.date >= today && c.date <= end)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 7)
    .map(({ date, rate }) => ({ date, rate }));
}
