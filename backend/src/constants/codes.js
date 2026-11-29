// 원본: db/schema.md "codes.js 원본". 이 파일을 직접 고치지 말고 원본을 고친 뒤 세 곳에 복사한다.
export const AGE_GROUPS = {
  '10s': '10대',
  '20s': '20대',
  '30s': '30대',
  '40s': '40대',
  '50plus': '50대 이상',
};
export const PURPOSES = {
  healing: '힐링',
  food: '맛집',
  activity: '액티비티',
  culture: '문화·역사',
  photo: '사진·감성',
};
export const COMPANIONS = { solo: '혼자', friends: '친구', couple: '연인', family: '가족' };
export const REGIONS = {
  seoul: '서울',
  busan: '부산',
  daegu: '대구',
  incheon: '인천',
  daejeon: '대전',
  ulsan: '울산',
  sejong: '세종',
  gyeonggi: '경기',
  gangwon: '강원',
  chungbuk: '충북',
  chungnam: '충남',
  jeonbuk: '전북',
  jeonnam_gwangju: '전남광주',
  gyeongbuk: '경북',
  gyeongnam: '경남',
  jeju: '제주',
};
export const STAY_TYPES = {
  hotel: '호텔',
  motel: '모텔',
  pension: '펜션',
  guesthouse: '게스트하우스',
  camping: '캠핑',
  hanok: '한옥',
  etc: '기타',
};
export const SOURCES = {
  tourapi: 'TourAPI',
  standard: '전국관광지정보표준데이터',
  visitjeju: '비짓제주',
  manual: '직접 입력',
};
export const EXPENSE_CATEGORIES = {
  transport: '교통',
  stay: '숙박',
  food: '식비',
  ticket: '입장료',
  etc: '기타',
};
export const ROLES = { user: '일반 회원', admin: '관리자' };
export const REVIEW_STATUSES = { pending: '검토 중', approved: '승인', rejected: '반려' };
export const LINK_TARGETS = { restaurant: '맛집', stay: '숙소' };

export const isCode = (map, value) => Object.prototype.hasOwnProperty.call(map, value);
