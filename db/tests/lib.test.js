// db/scripts/lib 검사. 실행: db 폴더에서 npm test (Node 기본 테스트, DB·TourAPI 접속 없음)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkTarget, dbNameFromUri } from '../scripts/lib/connect.js';
import { joinList, splitList } from '../scripts/lib/csv.js';
import {
  cleanTel,
  crowdArea,
  distanceKm,
  toBase,
  toCrowd,
  toImageUrls,
} from '../scripts/lib/tourapi.js';

test('거리: 서울시청–부산시청 약 325km', () => {
  const d = distanceKm({ lat: 37.5663, lng: 126.9779 }, { lat: 35.1798, lng: 129.075 });
  assert.ok(Math.abs(d - 325) < 5, `${d}`);
  assert.equal(distanceKm({ lat: 33.5, lng: 126.5 }, { lat: 33.5, lng: 126.5 }), 0);
});
import {
  parsePlaceRow,
  parseRestaurantRow,
  parseRows,
  parseStayRow,
} from '../scripts/lib/validate.js';

const place = {
  id: '126508',
  name: '경포해변',
  region: 'gangwon',
  summary: '바다와 호수를 함께 걷는 강릉 대표 해변',
  ages: '20s|30s',
  purposes: 'photo|healing',
  companions: 'friends|couple',
  fee: '0',
  hours: '',
  priceDate: '2026-12-01',
  restaurantIds: '',
  stayIds: '',
};

test('splitList·joinList: | 구분, 공백·빈 값 제거', () => {
  assert.deepEqual(splitList(' 20s | 30s ||'), ['20s', '30s']);
  assert.deepEqual(splitList(''), []);
  assert.equal(joinList(['a', 'b']), 'a|b');
});

test('여행지: 올바른 행은 오류 없이 문서로 바뀜', () => {
  const { doc, errors } = parsePlaceRow(place);
  assert.deepEqual(errors, []);
  assert.equal(doc.fee, 0);
  assert.equal(doc.hours, null);
  assert.deepEqual(doc.ages, ['20s', '30s']);
  assert.ok(!('restaurantIds' in doc), '빈 목록 칸은 바꾸지 않음');
});

test('여행지: 코드가 아닌 값·가격 형식·날짜·한 줄 소개 길이를 잡아냄', () => {
  const { errors } = parsePlaceRow({
    ...place,
    region: 'gwangju',
    purposes: '사진',
    fee: '3,000원',
    priceDate: '2026-02-30',
    summary: '가'.repeat(61),
  });
  assert.equal(errors.length, 5);
});

test('여행지: 태그가 비면 오류', () => {
  const { errors } = parsePlaceRow({ ...place, companions: '' });
  assert.ok(errors.some((e) => e.startsWith('companions')));
});

test('직접 입력 여행지: 주소·좌표·소개 필수, id와 지역이 맞아야 함', () => {
  const ok = parsePlaceRow({
    ...place,
    id: 'manual-gangwon-01',
    address: '강원특별자치도 강릉시',
    lat: '37.80',
    lng: '128.90',
    description: '상세 소개',
  });
  assert.deepEqual(ok.errors, []);
  assert.equal(ok.doc.source, 'manual');
  const bad = parsePlaceRow({ ...place, id: 'manual-jeju-01', lat: '12', lng: '' });
  assert.ok(bad.errors.some((e) => e.startsWith('id: 직접 입력')));
  assert.ok(bad.errors.some((e) => e.startsWith('lat')));
  assert.ok(bad.errors.some((e) => e.startsWith('address')));
});

test('맛집·숙소: 최저가가 최고가보다 크면 오류, 숙소 유형 코드 검사', () => {
  assert.equal(
    parseRestaurantRow({ id: '1', name: '식당', priceMin: '15000', priceMax: '9000' }).errors
      .length,
    1,
  );
  assert.deepEqual(
    parseRestaurantRow({ id: '1', name: '식당', menu: '', priceMin: '', priceMax: '' }).errors,
    [],
  );
  assert.equal(
    parseStayRow({ id: '2', name: '숙소', type: 'villa', priceMin: '', priceMax: '' }).errors
      .length,
    1,
  );
});

test('파일 검사: 줄 번호와 중복 id', () => {
  const { errors } = parseRows([place, place], parsePlaceRow, 'places.csv');
  assert.deepEqual(errors, ['places.csv 3행: id "126508"가 중복됨']);
});

test('접속 안전장치: DB 이름 읽기, 시연 DB는 --prod 없이 거부', () => {
  assert.equal(
    dbNameFromUri('mongodb+srv://u:p%40w@host.mongodb.net/travel_dev?retryWrites=true'),
    'travel_dev',
  );
  assert.throws(() => checkTarget('travel_prod', false), /--prod/);
  assert.doesNotThrow(() => checkTarget('travel_prod', true));
  assert.throws(() => checkTarget('', false), /데이터베이스 이름/);
});

test('TourAPI 항목 변환: 좌표·사진·전화', () => {
  const b = toBase({
    contentid: 126508,
    title: '경포해변',
    addr1: '강원특별자치도 강릉시',
    addr2: '',
    mapx: '128.9',
    mapy: '37.8',
    firstimage: '',
    tel: '033-640-4531<br>033-1',
  });
  assert.deepEqual(b, {
    _id: '126508',
    name: '경포해변',
    address: '강원특별자치도 강릉시',
    lat: 37.8,
    lng: 128.9,
    image: null,
    tel: '033-640-4531',
    source: 'tourapi',
  });
  assert.equal(cleanTel(''), null);
});

test('추가 사진: 대표 사진·중복 빼고 https로, 최대 개수', () => {
  const items = [
    { originimgurl: 'http://tong.visitkorea.or.kr/a.jpg' },
    { originimgurl: 'https://tong.visitkorea.or.kr/b.jpg' },
    { originimgurl: 'http://tong.visitkorea.or.kr/b.jpg' },
    { originimgurl: '' },
    { originimgurl: 'https://tong.visitkorea.or.kr/c.jpg' },
  ];
  assert.deepEqual(toImageUrls(items, 'http://tong.visitkorea.or.kr/a.jpg'), [
    'https://tong.visitkorea.or.kr/b.jpg',
    'https://tong.visitkorea.or.kr/c.jpg',
  ]);
  assert.deepEqual(toImageUrls(items, null, 1), ['https://tong.visitkorea.or.kr/a.jpg']);
  assert.deepEqual(toImageUrls([], null), []);
});

test('직접 입력 id: 지역 부분이 실제 지역 코드여야 함', () => {
  const row = {
    name: '식당',
    address: '주소',
    lat: '37.5',
    lng: '127.0',
    priceMin: '',
    priceMax: '',
  };
  const idError = (id) =>
    parseRestaurantRow({ ...row, id }).errors.some((e) => e.startsWith('id:'));
  assert.equal(idError('manual-jeju-03'), false);
  assert.equal(idError('manual-jeonnam_gwangju-12'), false);
  assert.equal(idError('manual-mars-01'), true);
  assert.equal(idError('manual-jeju-3'), true);
});

test('cloudinary: 서명은 Cloudinary 문서 예시와 같다', async () => {
  const { sign } = await import('../scripts/lib/cloudinary.js');
  const params = {
    eager: 'w_400,h_300,c_pad|w_260,h_200,c_crop',
    public_id: 'sample_image',
    timestamp: 1315060510,
  };
  assert.equal(sign(params, 'abcd'), 'bfd09f95f331f558cbd1320e67aa8d488770583e');
});

test('cloudinary: TourAPI 주소만 고르고, http·https는 같은 public_id', async () => {
  const { isTourApiUrl, publicIdFor } = await import('../scripts/lib/cloudinary.js');
  assert.equal(isTourApiUrl('https://tong.visitkorea.or.kr/cms/a.jpg'), true);
  assert.equal(isTourApiUrl('https://res.cloudinary.com/x/image/upload/a.jpg'), false);
  assert.equal(isTourApiUrl(null), false);
  const a = publicIdFor('http://tong.visitkorea.or.kr/cms/a.jpg');
  assert.equal(a, publicIdFor('https://tong.visitkorea.or.kr/cms/a.jpg'));
  assert.match(a, /^travel-guide\/tourapi\/[0-9a-f]{20}$/);
});

test('cloudinary: replaceUrls는 바꾼 주소만 교체하고 대표 사진과 겹치는 추가 사진을 뺀다', async () => {
  const { replaceUrls } = await import('../scripts/lib/cloudinary.js');
  const map = new Map([
    ['https://tong/a', 'https://res/A'],
    ['https://tong/b', 'https://res/B'],
  ]);
  assert.deepEqual(
    replaceUrls({ image: 'https://tong/a', images: ['https://tong/b', 'https://tong/c'] }, map),
    { image: 'https://res/A', images: ['https://res/B', 'https://tong/c'] },
  );
  // fetch images를 다시 돌려 대표 사진과 같은 원본이 추가 사진에 다시 들어온 경우
  assert.deepEqual(replaceUrls({ image: 'https://res/A', images: ['https://tong/a'] }, map), {
    image: 'https://res/A',
    images: [],
  });
  assert.equal(replaceUrls({ image: 'https://res/A', images: [] }, map), null);
  assert.equal(replaceUrls({ image: null }, map), null);
});

test('toCrowd: 이름이 맞는 관광지만 날짜별 rate, 날짜순·0~100', () => {
  const items = [
    { baseYmd: '20261203', tAtsNm: '경복궁', cnctrRate: '55.5' },
    { baseYmd: '20261201', tAtsNm: '경복 궁', cnctrRate: 120 },
    { baseYmd: '20261202', tAtsNm: '창덕궁', cnctrRate: 10 },
    { baseYmd: '2026-12-04', tAtsNm: '경복궁', cnctrRate: 1 },
    { baseYmd: '20261205', tAtsNm: '경복궁', cnctrRate: 'x' },
  ];
  assert.deepEqual(toCrowd(items, '경복궁'), [
    { date: '2026-12-01', rate: 100 },
    { date: '2026-12-03', rate: 55.5 },
  ]);
  assert.deepEqual(toCrowd([], '경복궁'), []);
});

test('toCrowd: 빈 값 제외, 정확히 같은 이름 우선, 빈 이름이면 없음', () => {
  const items = [
    { baseYmd: '20261201', tAtsNm: '경복궁 별빛야행', cnctrRate: 90 },
    { baseYmd: '20261201', tAtsNm: '경복궁', cnctrRate: 40 },
    { baseYmd: '20261202', tAtsNm: '경복궁', cnctrRate: '' },
    { baseYmd: '20261203', tAtsNm: '경복궁', cnctrRate: null },
  ];
  assert.deepEqual(toCrowd(items, '경복궁'), [{ date: '2026-12-01', rate: 40 }]);
  assert.deepEqual(toCrowd(items, ''), []);
});

test('crowdArea: 시·도 2자리 + 시·군·구 3자리, 세종 5자리, 없으면 null', () => {
  assert.deepEqual(crowdArea({ lDongRegnCd: '30', lDongSignguCd: '170' }), {
    areaCd: '30',
    signguCd: '30170',
  });
  assert.deepEqual(crowdArea({ lDongRegnCd: '36110', lDongSignguCd: '' }), {
    areaCd: '36',
    signguCd: '36110',
  });
  assert.equal(crowdArea({ lDongRegnCd: '11' }), null);
  assert.equal(crowdArea(undefined), null);
});
