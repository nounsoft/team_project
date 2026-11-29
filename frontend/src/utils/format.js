const seoulDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' });

export const formatWon = (n) => (n == null ? '정보 없음' : `${n.toLocaleString('ko-KR')}원`);

// "2026-11-20" 또는 ISO 시각 → "2026.11.20"(한국 시간)
export function formatDate(value) {
  if (!value) return '';
  const day = /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : seoulDate.format(new Date(value));
  return day.replaceAll('-', '.');
}

export const todayKst = () => seoulDate.format(new Date());

// 27000 → "2.7만", 9000 → "9,000"
const short = (n) =>
  n >= 10000 ? `${Number((n / 10000).toFixed(1))}만` : n.toLocaleString('ko-KR');

export const formatRange = ({ min, max }) =>
  min === max ? `${short(min)} 원` : `${short(min)}~${short(max)} 원`;

export const stars = (rating) => '★'.repeat(rating) + '☆'.repeat(5 - rating);
