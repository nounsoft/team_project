# DB 스키마 (원본 문서)

이 문서가 DB 구조의 **단 하나의 원본**이다. `backend/src/models/`, `db/scripts/`, `frontend/src/constants/`는 모두 이 문서를 그대로 따른다.
이 문서를 바꾸는 사람은 DB 담당이고, 바꿀 때는 팀 채팅에 먼저 알린 뒤 백엔드 담당과 같은 날 모델 코드를 고친다.

## 문서 버전

| 버전 | 날짜 | 바뀐 것 | 승인 |
| --- | --- | --- | --- |
| v1 | 2026-11-29 | 첫 작성 | (1일차 확정 시 승인자 기입) |
| v2 | 2026-11-29 | 스키마 검토 반영: 맛집·숙소 `image`, 세 컬렉션 `tel` 추가 / 시·도 16개(`gwangju`·`jeonnam` → `jeonnam_gwangju`) / 점수 목적 3·연령대 2·동행 1 / 예상 비용을 1인·숙소로 나눔 / 인접 여행지 50km 이내 / 인덱스 정리 | DB 담당(1일차 확정 전) |
| v3 | 2026-11-29 | 여행지 개수: 기본 34곳 + 확장 최대 98곳 = 최대 132곳 / 전남광주 TourAPI 코드 확인 결과 반영. 필드·코드 값 변경 없음 | DB 담당(1일차 확정 전) |

- 계약 변경 PR마다 이 표에 한 줄을 추가하고 버전을 올린다(v1 → v2). 4일차 이후에는 필드 추가만 가능하다.
- AI 도구는 작업을 시작할 때 이 표의 마지막 버전을 확인하고, PR 설명에 "기준: schema.md vN"을 적는다.

### 이 문서를 바꿀 때 함께 확인할 곳

이 문서는 다른 문서와 코드가 따라가는 원본이다. 아래 중 해당하는 곳을 **같은 PR에서** 함께 고친다(1일차 확정 뒤에는 `contract/` 브랜치, 백엔드 담당 승인).

| 바꾼 것 | 함께 고칠 곳 |
| --- | --- |
| 코드 값(연령대·목적·동행·지역·숙소 유형 등) | 아래 "codes.js 원본" → `frontend/src/constants/codes.js`, `backend/src/constants/codes.js`, `db/scripts/lib/codes.js`에 복사 → 최상위 `npm run check:codes` |
| 필드 추가·삭제·이름·타입 | `docs/api.md`(공통 객체·응답 예시, 문서 버전), `backend/AGENTS.md` 5절 응답 변환표, `frontend/src/mocks/`(가짜 응답) |
| 숫자 규칙(글자 수, 개수, 범위, 해시 강도) | `backend/AGENTS.md` 8절 입력 검증표, `docs/api.md` 검증 문구, `frontend/AGENTS.md` 7절(사진 장수·용량) |
| 계산 규칙(추천 점수, 비슷한 여행지, 거리, 인접 여행지, 예상 비용) | `backend/AGENTS.md` 9절(함수)·10절(테스트 값), `docs/api.md` 해당 API 설명 |
| 인덱스 | `backend/AGENTS.md` 5절(모델에 선언하는 인덱스) |
| CSV로 넣는 필드(태그·가격) | `db/AGENTS.md` 8절 CSV 열 목록, 공유 스프레드시트 열 이름 |
| 시연 데이터에 쓰는 필드(users·records) | `db/AGENTS.md` 9절 시연 데이터 |

## 1. 공통 규칙

| 항목 | 규칙 |
| --- | --- |
| DB 이름 | 개발용 `travel_dev`, 시연용 `travel_prod`. 접속 주소(`MONGODB_URI`)의 경로에 DB 이름을 넣는다. 예: `mongodb+srv://USER:PASS@CLUSTER/travel_dev?retryWrites=true&w=majority` |
| 컬렉션 이름 | 소문자 복수형: `users`, `places`, `restaurants`, `stays`, `records` |
| 필드 이름 | camelCase 영어 (`priceMin`, `isPublic`). 한글 필드 이름 금지 |
| 태그·지역·유형 값 | 아래 "4. 코드 값" 표의 **영문 코드**만 저장한다. 한글 표시는 화면에서만 바꾼다 |
| 금액 | 원 단위 정수. 0 = 무료, `null` = 정보 없음 |
| 좌표 | `lat`(위도), `lng`(경도), WGS84 소수. TourAPI의 `mapy` → `lat`, `mapx` → `lng` |
| 날짜 | DB에는 `Date` 타입. 단, `priceDate`는 `"YYYY-MM-DD"` 문자열 |
| `_id` | `places`·`restaurants`·`stays`는 **문자열**: TourAPI 데이터는 `contentid` 그대로(예: `"126508"`), 직접 입력한 데이터는 `"manual-<지역코드>-<번호>"`(예: `"manual-jeju-01"`). `users`·`records`는 MongoDB가 만드는 `ObjectId` |
| API로 나갈 때 | `_id`는 `id`(문자열)로 바꾸고 `__v`는 뺀다. 화면 코드는 `_id`를 쓰지 않는다 |
| 생성·수정 시각 | 모든 컬렉션에 `createdAt`, `updatedAt` (Mongoose `timestamps: true`, 스크립트는 직접 넣음) |

## 2. 컬렉션

### users

| 필드 | 타입 | 필수 | 규칙 |
| --- | --- | --- | --- |
| `_id` | ObjectId | 자동 | |
| `email` | string | 예 | 소문자로 저장, 고유(unique 인덱스), 최대 100자 |
| `passwordHash` | string | 예 | bcrypt 해시(cost 10). 어떤 응답에도 넣지 않음(`select: false`) |
| `nickname` | string | 예 | 2~20자 |
| `ageGroup` | string | 예 | `ageGroup` 코드. 로그인한 사용자의 조건 선택 화면에서 연령대 기본값으로도 쓴다 |
| `agreedAt` | Date | 예 | 개인정보 수집 동의 시각 |
| `createdAt`, `updatedAt` | Date | 자동 | |

인덱스: `{ email: 1 }` unique

### places (여행지)

| 필드 | 타입 | 필수 | 규칙 |
| --- | --- | --- | --- |
| `_id` | string | 예 | 위 `_id` 규칙 |
| `name` | string | 예 | |
| `summary` | string | 예 | 한 줄 소개, 60자 이내 |
| `description` | string | 예 | 상세 소개 |
| `region` | string | 예 | `region` 코드 |
| `address` | string | 예 | |
| `lat`, `lng` | number | 예 | |
| `hours` | string \| null | | 예: `"09:00-18:00"`, 모르면 `null` |
| `tel` | string \| null | | 대표 전화(예: `"033-123-4567"`). TourAPI `tel`, 비어 있으면 `null` |
| `fee` | number \| null | | 입장료(원). 0 = 무료 |
| `image` | string \| null | | 대표 사진 URL(TourAPI 제공 사진만) |
| `ages` | string[] | 예 | `ageGroup` 코드, 1개 이상 |
| `purposes` | string[] | 예 | `purpose` 코드, 1개 이상 |
| `companions` | string[] | 예 | `companion` 코드, 1개 이상 |
| `restaurantIds` | string[] | 예 | `restaurants._id`, 3개 권장 |
| `stayIds` | string[] | 예 | `stays._id`, 2개 권장 |
| `priceDate` | string \| null | | 가격을 조사한 날 `"YYYY-MM-DD"` |
| `source` | string | 예 | `source` 코드 |
| `createdAt`, `updatedAt` | Date | 자동 | |

인덱스: 없음(추천은 여행지 전부(최대 132곳)를 읽어 계산하므로 필요 없음)
관계: 여행지 → 맛집·숙소는 **places 쪽 배열에만** 저장한다(맛집·숙소 쪽에 placeId를 두지 않는다).

### restaurants (맛집)

| 필드 | 타입 | 필수 | 규칙 |
| --- | --- | --- | --- |
| `_id` | string | 예 | 위 `_id` 규칙 |
| `name` | string | 예 | |
| `menu` | string \| null | | 대표 메뉴 |
| `image` | string \| null | | 대표 사진 URL(TourAPI 제공 사진만, 없으면 `null`) |
| `tel` | string \| null | | 전화번호. TourAPI `tel`, 비어 있으면 `null` |
| `priceMin`, `priceMax` | number \| null | | 1인 한 끼 가격(원), `priceMin <= priceMax` |
| `address` | string | 예 | |
| `lat`, `lng` | number | 예 | |
| `source` | string | 예 | `source` 코드 |
| `createdAt`, `updatedAt` | Date | 자동 | |

### stays (숙소)

| 필드 | 타입 | 필수 | 규칙 |
| --- | --- | --- | --- |
| `_id` | string | 예 | 위 `_id` 규칙 |
| `name` | string | 예 | |
| `type` | string | 예 | `stayType` 코드 |
| `image` | string \| null | | 대표 사진 URL(TourAPI 제공 사진만, 없으면 `null`) |
| `tel` | string \| null | | 전화번호. TourAPI `tel`, 비어 있으면 `null` |
| `priceMin`, `priceMax` | number \| null | | 1박 **객실** 가격(원, 1인 가격 아님) |
| `address` | string | 예 | |
| `lat`, `lng` | number | 예 | |
| `source` | string | 예 | `source` 코드 |
| `createdAt`, `updatedAt` | Date | 자동 | |

### records (여행 기록 = 방문 이력 + 후기)

| 필드 | 타입 | 필수 | 규칙 |
| --- | --- | --- | --- |
| `_id` | ObjectId | 자동 | |
| `userId` | ObjectId | 예 | `users._id` |
| `placeId` | string | 예 | `places._id` |
| `visitedAt` | Date | 예 | 방문일(오늘 이후 날짜 금지) |
| `rating` | number | 예 | 정수 1~5 |
| `text` | string | | 0~1,000자, 기본 `""` |
| `images` | `{ url, publicId }[]` | | 0~5개. `url`은 우리 Cloudinary 주소, `publicId`는 `travel-guide/records/`로 시작 |
| `isPublic` | boolean | 예 | 기본 `false`. `true`면 여행지 상세에 후기로 보임 |
| `expenses` | `{ category, amount }[]` | | (시간 남으면) `category`는 `expenseCategory` 코드, `amount`는 0 이상 정수 |
| `createdAt`, `updatedAt` | Date | 자동 | |

인덱스: `{ userId: 1, visitedAt: -1 }`(내 기록 최신 방문순, 내가 가본 곳), `{ placeId: 1, isPublic: 1, createdAt: -1 }`(여행지의 공개 후기 최신순)
"가본 곳" = 그 사용자의 `records`에 `placeId`가 하나라도 있는 여행지.

## 3. 계산 규칙 (백엔드가 계산, 화면은 표시만)

| 이름 | 규칙 |
| --- | --- |
| 추천 점수 `score` | **목적 일치 3점** + 연령대 일치 2점 + 동행 일치 1점 (만점 6점, 동행을 안 고르면 동행 0점). 목적을 더 무겁게 봐서 "비슷한 여행지"에서 목적이 맞는 곳이 먼저 나온다 |
| 추천 결과 `items` | 연령대와 목적이 **둘 다** 맞는 곳. 점수 높은 순, 같으면 `name` 가나다순 |
| 비슷한 여행지 `similar` | `items`가 3곳 미만일 때만: 연령대나 목적 중 **하나만** 맞는 곳, 점수 순 최대 6곳. 3곳 이상이면 빈 배열 |
| 가본 곳 제외 | 로그인 상태이고 `includeVisited`가 `false`(기본)면 `items`와 `similar` 모두에서 뺀다 |
| 거리 `distanceKm` | 두 좌표의 하버사인 거리(km), 소수 첫째 자리 반올림 |
| 인접 여행지 `nearby` | 자기 자신을 뺀 여행지 중 **직선거리 50km 이내**에서 가까운 순 최대 3곳. 없으면 빈 배열(화면은 섹션을 숨김) |
| 예상 비용 `cost` | **둘로 나눠** 계산한다(숙소 가격은 1인이 아니라 객실 가격이라서). ① `perPerson`(1인): `min` = 입장료 + 맛집 `priceMin` 최솟값 × 3, `max` = 입장료 + 맛집 `priceMax` 최댓값 × 3. ② `stay`(숙소 1박 객실): `min` = 숙소 `priceMin` 최솟값, `max` = 숙소 `priceMax` 최댓값, 숙소 가격이 하나도 없으면 `null`. 입장료가 `null`이면 0으로 계산하고 `missing`에 `"fee"`, 맛집 가격이 없으면 식사를 0으로 계산하고 `"food"`, 숙소 가격이 없으면 `"stay"`를 넣는다. 교통비 제외 |

## 4. 코드 값

화면의 한글 표시는 `frontend/src/constants/codes.js`, 검증은 `backend/src/constants/codes.js`에 **이 표를 그대로 복사**해서 쓴다. 이 표를 바꾸면 두 파일을 같은 날 함께 고친다.

### ageGroup (연령대)

| 코드 | 표시 |
| --- | --- |
| `10s` | 10대 |
| `20s` | 20대 |
| `30s` | 30대 |
| `40s` | 40대 |
| `50plus` | 50대 이상 |

### purpose (여행 목적)

| 코드 | 표시 | 태그 붙이는 기준 |
| --- | --- | --- |
| `healing` | 힐링 | 자연, 조용함, 산책 위주 |
| `food` | 맛집 | 지역 대표 음식, 시장, 먹거리 골목 |
| `activity` | 액티비티 | 체험, 레포츠, 산책보다 활동량이 많은 곳 |
| `culture` | 문화·역사 | 유적, 박물관, 전통 마을 |
| `photo` | 사진·감성 | 경치, 포토존, 카페 거리 |

### companion (동행)

| 코드 | 표시 | 태그 붙이는 기준 |
| --- | --- | --- |
| `solo` | 혼자 | 혼자 가도 어색하지 않음 |
| `friends` | 친구 | 함께 즐길 거리가 있음 |
| `couple` | 연인 | 분위기, 산책·전망 |
| `family` | 가족 | 주차 가능, 유아·어르신이 이동하기 쉬움 |

연령대 태그 기준: 10대·20대는 트렌디한 명소·대중교통 접근성, 50대 이상은 걷는 거리가 짧고 휴식 공간이 있는 곳.

### region (시·도)

| 코드 | 표시 | 코드 | 표시 |
| --- | --- | --- | --- |
| `seoul` | 서울 | `gyeonggi` | 경기 |
| `busan` | 부산 | `gangwon` | 강원 |
| `daegu` | 대구 | `chungbuk` | 충북 |
| `incheon` | 인천 | `chungnam` | 충남 |
| `daejeon` | 대전 | `jeonbuk` | 전북 |
| `ulsan` | 울산 | `jeonnam_gwangju` | 전남광주 |
| `sejong` | 세종 | `gyeongbuk` | 경북 |
| `jeju` | 제주 | `gyeongnam` | 경남 |

> 16개. 2026-07-01 광주광역시와 전라남도가 **전남광주통합특별시**로 통합되어 `jeonnam_gwangju` 하나로 쓴다. 여행지는 기본 34곳(전남광주 4곳, 나머지 15개 시·도는 2곳씩) + 확장 최대 98곳(시·도별 6곳, 전남광주 8곳) = 최대 132곳.
> TourAPI 확인(2026-11-29): 전남광주는 통합 코드 하나(`lDongRegnCd=12`, 주소 "전남광주통합특별시")로 오고, 세종은 `36110`이다. 저장되는 `region`은 `places.csv`의 값을 쓴다.

### stayType (숙소 유형)

`hotel` 호텔, `motel` 모텔, `pension` 펜션, `guesthouse` 게스트하우스, `camping` 캠핑, `hanok` 한옥, `etc` 기타

### source (데이터 출처)

`tourapi` 한국관광공사 TourAPI, `standard` 전국관광지정보표준데이터, `visitjeju` 비짓제주, `manual` 직접 입력

### expenseCategory (지출 항목, 시간 남으면)

`transport` 교통, `stay` 숙박, `food` 식비, `ticket` 입장료, `etc` 기타

### codes.js 원본 (세 폴더에 글자 하나 바꾸지 않고 복사)

아래 파일을 `frontend/src/constants/codes.js`, `backend/src/constants/codes.js`, `db/scripts/lib/codes.js`에 **똑같이** 둔다. 세 파일이 다르면 버그다. 코드 값을 바꿀 때는 이 문서와 세 파일을 한 PR에서 함께 고치고, 최상위에서 `npm run check:codes`로 확인한다(줄바꿈 방식 차이는 무시하고 글자를 비교).

```js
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

export const isCode = (map, value) => Object.prototype.hasOwnProperty.call(map, value);
```

## 5. 문서 예시

```json
{
  "_id": "126508",
  "name": "여행지 이름",
  "summary": "한 줄 소개",
  "description": "상세 소개",
  "region": "gangwon",
  "address": "강원특별자치도 ...",
  "lat": 37.7519,
  "lng": 128.8761,
  "hours": "09:00-18:00",
  "tel": "033-000-0000",
  "fee": 0,
  "image": "https://tong.visitkorea.or.kr/...",
  "ages": ["20s", "30s"],
  "purposes": ["photo", "healing"],
  "companions": ["friends", "couple"],
  "restaurantIds": ["2788211", "2789312", "manual-gangwon-01"],
  "stayIds": ["142785", "2605411"],
  "priceDate": "2026-12-01",
  "source": "tourapi",
  "createdAt": "2026-12-01T09:00:00.000Z",
  "updatedAt": "2026-12-01T09:00:00.000Z"
}
```
