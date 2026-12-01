import { MAX_PHOTOS } from './image.js';

// visitedAt "YYYY-MM-DD"를 "2026년 7월 7일 화요일"로. UTC로 읽고 UTC로 써서 날짜가 밀리지 않게 한다
export const diaryDate = new Intl.DateTimeFormat('ko-KR', {
  dateStyle: 'full',
  timeZone: 'UTC',
});

// 앨범 "일기 채우기" 항목(앨범 화면의 카드, 마이페이지 책장의 "일기 N/6" 표시가 같이 쓴다)
export function fillItems(record) {
  return [
    { done: Boolean(record.title), title: '제목 붙이기', hint: `예: ${record.placeName} 여행` },
    {
      done: record.images.length > 0,
      title: '사진 붙이기',
      hint: `${MAX_PHOTOS}장까지. 첫 사진이 표지가 돼요`,
    },
    { done: Boolean(record.text), title: '이야기 쓰기', hint: '기억에 남은 순간을 적어 보세요' },
    { done: record.restaurants.length > 0, title: '먹은 곳 적기', hint: '맛집 5곳까지' },
    { done: record.stays.length > 0, title: '잔 곳 적기', hint: '숙소 3곳까지' },
    {
      done: record.expenses?.length > 0,
      title: '가계부 적기',
      hint: '교통·숙박·식비·입장료. 나만 보여요',
    },
  ];
}
