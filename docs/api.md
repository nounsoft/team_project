# API 명세 (프론트·백엔드 공통 약속)

이 문서가 API의 **단 하나의 원본**이다. 백엔드는 이 형식 그대로 응답하고, 프론트는 이 형식 그대로 읽는다. `frontend/src/mocks/`의 가짜 응답도 이 문서의 예시를 그대로 쓴다.
필드 이름과 코드 값은 `db/schema.md`를 따른다. 이 문서를 바꿀 때는 팀 채팅에 먼저 알리고, 프론트·백엔드가 같은 날 함께 고친다.

## 문서 버전

| 버전 | 날짜 | 바뀐 것 | 승인 |
| --- | --- | --- | --- |
| v1 | 2026-11-29 | 첫 작성 | (1일차 확정 시 승인자 기입) |
| v2 | 2026-11-29 | schema.md v2 반영: Restaurant·Stay에 `image`·`tel`, 여행지 상세에 `tel`, `cost`를 `perPerson`·`stay`로 나눔, `nearby` 50km 이내, 점수 만점 6 | DB 담당(1일차 확정 전) |
| v3 | 2026-11-29 | schema.md v4 반영: 여행지 상세·Restaurant·Stay에 `images`, Restaurant·Stay에 `blogLinks`, User에 `role`, 여행지 소개 코너(`/api/posts`), 블로그 링크 제안(`/api/blog-links`), 관리자 API(`/api/admin/...`, 4절), 업로드 서명에 `kind` | DB 담당·팀장(팀원 합류 전). 4절 상세 요청·응답은 백엔드 담당이 합류 후 확인 |
| v4 | 2026-11-29 | schema.md v5 반영: Record를 여행 앨범으로(`placeId` 선택, `placeName`·`region`·`title`·`restaurants`·`stays`, 사진 20장), 공개 앨범 = 추천 글(`GET /api/records/public`, `GET /api/records/:id`), Review에 앨범 필드. `/api/posts`·`/api/blog-links`(회원 제안)·업로드 서명 `kind` 없앰, 블로그 링크는 관리자 API만 | DB 담당·팀장(팀원 합류 전) |
| v5 | 2026-12-01 | schema.md v8 반영(추가만): 찜 — PlaceSummary·여행지 상세에 `wished`, `GET /api/wishes`·`PUT`·`DELETE /api/wishes/:placeId`(5절) / 앨범 경비 `expenses` 받기(POST·PUT 검증) / 여행지 상세에 혼잡도 예측 `crowd` | DB 담당·팀장 작성 |
| v6 | 2026-12-02 | 필드 추가만: 추천(`GET /api/places/recommend`)의 `items`·`similar` 항목에 `cost`(여행지 상세 `cost`와 같은 형식). 화면의 예산 필터용(예산 구간 계산은 화면 몫, 3절 추천 설명) | 팀장 작성, 백엔드 담당 확인 요청 |
| v7 | 2026-12-03 | 필드 추가만: 추천(`GET /api/places/recommend`)의 `items`·`similar` 항목에 `lat`·`lng`(여행지 상세 `place.lat`·`lng`와 같은 값). 추천 결과 지도용(지금은 화면이 여행지마다 상세를 따로 불러 48곳에 약 17초) | 팀장 작성, 백엔드 담당 확인 요청 |

- 계약 변경 PR마다 이 표에 한 줄을 추가하고 버전을 올린다(v1 → v2). 11/30(월) 코딩 시작 뒤에는 필드 추가만 가능하다.
- AI 도구는 작업을 시작할 때 이 표의 마지막 버전을 확인하고, PR 설명에 "기준: api.md vN"을 적는다.

## 1. 공통 규칙

| 항목 | 규칙 |
| --- | --- |
| 주소 | 모든 API는 `/api`로 시작. 서버 주소는 화면의 `VITE_API_URL` (로컬: `http://localhost:4000`) |
| 요청·응답 형식 | JSON (`Content-Type: application/json`). 사진 파일은 서버로 보내지 않는다 |
| 로그인 | `Authorization: Bearer <token>` 헤더. 토큰은 JWT, 만료 1일 |
| 성공 응답 | `{ "data": ... }` |
| 실패 응답 | `{ "error": { "code": "코드", "message": "사용자에게 보여줄 한국어 문장" } }` |
| 날짜 | 응답의 시각은 ISO 문자열(`"2026-12-01T09:00:00.000Z"`), 방문일 `visitedAt`은 요청·응답 모두 `"YYYY-MM-DD"` |
| id | 모든 id는 문자열 `id` 필드. `_id`는 응답에 없음 |
| 빈 값 | 모르는 값은 `null`. 빈 목록은 `[]` |

### 오류 코드

| HTTP | code | 언제 |
| --- | --- | --- |
| 400 | `VALIDATION_ERROR` | 입력값이 규칙에 안 맞음 (`message`에 어떤 값이 틀렸는지) |
| 401 | `UNAUTHORIZED` | 토큰이 없거나 만료됨 → 화면은 토큰을 지우고 로그인 화면으로 |
| 401 | `INVALID_CREDENTIALS` | 로그인 실패. message는 항상 "이메일 또는 비밀번호가 올바르지 않습니다" |
| 403 | `FORBIDDEN` | 남의 기록·글을 고치거나 지우려 함, 관리자 API를 관리자가 아닌 사람이 부름, 차단된 사용자 |
| 404 | `NOT_FOUND` | 여행지·기록이 없음 |
| 409 | `EMAIL_TAKEN` | 이미 가입된 이메일 |
| 409 | `DUPLICATE` | 같은 맛집·숙소에 같은 블로그 주소가 이미 있음(관리자) |
| 429 | `TOO_MANY_REQUESTS` | 로그인·가입 시도, 앨범 작성이 너무 많음 |
| 500 | `SERVER_ERROR` | 그 밖의 서버 오류 (message: "잠시 후 다시 시도해 주세요") |

## 2. 공통 객체

```jsonc
// User
{ "id": "6750f0c2a1b2c3d4e5f60718", "email": "user@example.com", "nickname": "여행자", "ageGroup": "20s", "role": "user" }

// PlaceSummary (카드에 쓰는 요약)
{
  "id": "126508", "name": "여행지 이름", "summary": "한 줄 소개", "region": "gangwon",
  "image": "https://tong.visitkorea.or.kr/...",
  "ages": ["20s", "30s"], "purposes": ["photo", "healing"], "companions": ["friends", "couple"],
  "score": 6, "visited": false, "wished": false
}

// Restaurant
{ "id": "2788211", "name": "맛집 이름", "menu": "막국수", "priceMin": 9000, "priceMax": 13000,
  "image": "https://tong.visitkorea.or.kr/...", "images": ["https://tong.visitkorea.or.kr/..."], "tel": "033-000-0000",
  "blogLinks": [{ "id": "6752...", "title": "블로그 글 제목", "url": "https://blog.naver.com/..." }],
  "address": "...", "lat": 37.75, "lng": 128.88, "distanceKm": 1.2 }

// Stay
{ "id": "142785", "name": "숙소 이름", "type": "pension", "priceMin": 80000, "priceMax": 150000,
  "image": null, "images": [], "tel": null, "blogLinks": [],
  "address": "...", "lat": 37.76, "lng": 128.90, "distanceKm": 2.4 }

// Review (추천 글 = 공개 앨범. 이메일·userId는 넣지 않음)
{ "id": "6751...", "nickname": "여행자", "title": "가을 단풍 명소", "placeId": "126508", "placeName": "여행지 이름", "region": "gangwon",
  "rating": 5, "text": "여행 이야기",
  "images": [{ "url": "https://res.cloudinary.com/...", "publicId": "travel-guide/records/abc" }],
  "restaurants": [{ "name": "근처 막국수집", "url": "https://blog.naver.com/..." }], "stays": [{ "name": "바닷가 펜션", "url": null }],
  "visitedAt": "2026-11-20", "createdAt": "2026-11-21T10:00:00.000Z" }

// Record (내 앨범. 공개하면 위 Review 모양으로 다른 사람에게 보임)
{ "id": "6751...", "placeId": "126508", "placeName": "여행지 이름", "region": "gangwon", "title": "",
  "visitedAt": "2026-11-20", "rating": 5, "text": "여행 이야기",
  "images": [{ "url": "https://res.cloudinary.com/...", "publicId": "travel-guide/records/abc" }],
  "restaurants": [{ "name": "근처 막국수집", "url": "https://blog.naver.com/..." }], "stays": [],
  "isPublic": true, "isHiddenByAdmin": false, "expenses": [],
  "createdAt": "2026-11-21T10:00:00.000Z", "updatedAt": "2026-11-21T10:00:00.000Z" }
```

## 3. API 목록

| 메서드 | 주소 | 로그인 | 프론트 함수 (`frontend/src/api/`) |
| --- | --- | --- | --- |
| GET | `/api/health` | - | (배포 확인용, 화면에서 쓰지 않음) → `{ "data": { "ok": true } }` |
| POST | `/api/auth/signup` | - | `auth.js` → `signup(body)` |
| POST | `/api/auth/login` | - | `auth.js` → `login(body)` |
| GET | `/api/auth/me` | 필요 | `auth.js` → `getMe()` |
| GET | `/api/places/recommend` | 선택 | `places.js` → `getRecommendations(params)` |
| GET | `/api/places/search?q=&region=` | - | `places.js` → `searchPlaces(params)` (앨범 만들 때 우리 여행지 고르기) |
| GET | `/api/places/:id` | 선택 | `places.js` → `getPlace(id)` |
| GET | `/api/records/me` | 필요 | `records.js` → `getMyRecords()` |
| POST | `/api/records` | 필요 | `records.js` → `createRecord(body)` |
| PUT | `/api/records/:id` | 필요 | `records.js` → `updateRecord(id, body)` |
| DELETE | `/api/records/:id` | 필요 | `records.js` → `deleteRecord(id)` |
| POST | `/api/uploads/signature` | 필요 | `records.js` → `getUploadSignature()` |
| GET | `/api/records/public?region=&page=` | 선택 | `records.js` → `getStories(params)` (추천 글 코너) |
| GET | `/api/records/:id` | 선택 | `records.js` → `getRecord(id)` (본인 앨범 또는 공개 추천 글) |
| GET | `/api/wishes` | 필요 | `wishes.js` → `getWishes()` (v5, 5절) |
| PUT | `/api/wishes/:placeId` | 필요 | `wishes.js` → `addWish(placeId)` |
| DELETE | `/api/wishes/:placeId` | 필요 | `wishes.js` → `removeWish(placeId)` |
| (관리자) | `/api/admin/...` 4절 | 관리자 | `admin.js` |

"선택" = 토큰이 있으면 사용자 정보를 반영하고(가본 곳 표시·제외), 없어도 동작한다. 토큰이 잘못됐으면 없는 것처럼 처리한다.

로그인 "필요" API는 서버가 매번 DB에서 사용자를 다시 읽어, 지워졌으면 401 `UNAUTHORIZED`, 차단(`isBlocked`)이면 403 `FORBIDDEN`("이용이 제한된 계정입니다")이다. 예외: 차단돼도 `DELETE /api/records/:id`(내 앨범 지우기)는 된다. 로그인 "선택" API에서 차단 회원은 로그인 안 한 것처럼 처리한다.

### GET /api/places/search

쿼리: `q`(필수, 공백 제거 후 1~30자, 여행지 이름에 들어 있는 글자. 정규식 특수문자는 글자 그대로 찾음), `region`(선택, `region` 코드). 숨긴 여행지는 빼고 이름순 최대 20개.
응답 200: `{ "data": { "items": [ { "id": "126508", "name": "여행지 이름", "region": "gangwon", "image": "https://..." } ] } }`
실패: 400(`q` 없음·30자 초과, 틀린 `region`)

### POST /api/auth/signup

요청:
```json
{ "email": "user@example.com", "password": "password1234", "nickname": "여행자", "ageGroup": "20s", "agreed": true }
```
검증: email 형식·100자 이하, password 8~64자, nickname 2~20자, ageGroup 코드, `agreed`는 반드시 `true`.
응답 201:
```json
{ "data": { "token": "eyJhbGciOi...", "user": { "id": "6750f0c2a1b2c3d4e5f60718", "email": "user@example.com", "nickname": "여행자", "ageGroup": "20s", "role": "user" } } }
```
실패: 400 `VALIDATION_ERROR`, 409 `EMAIL_TAKEN`, 429

### POST /api/auth/login

요청: `{ "email": "user@example.com", "password": "password1234" }`
응답 200: signup과 같은 형식
실패: 401 `INVALID_CREDENTIALS`, 403 `FORBIDDEN`(차단된 계정: "이용이 제한된 계정입니다"), 429

### GET /api/auth/me

응답 200: `{ "data": { "user": { ...User } } }`
실패: 401 `UNAUTHORIZED`

### GET /api/places/recommend

쿼리: `age`(필수, ageGroup 코드), `purpose`(필수, purpose 코드), `companion`(선택, companion 코드), `includeVisited`(선택, `"true"`일 때만 가본 곳 포함)
예: `/api/places/recommend?age=20s&purpose=photo&companion=couple`
응답 200:
```json
{ "data": { "items": [ { "...": "PlaceSummary", "cost": { "...": "여행지 상세의 cost와 같은 형식" }, "lat": 37.7519, "lng": 128.8761 } ], "similar": [ { "...": "PlaceSummary", "cost": { "...": "같음" }, "lat": 35.1587, "lng": 129.1604 } ] } }
```
- `items`·`similar`를 만드는 규칙은 `db/schema.md` "3. 계산 규칙"
- 로그인하지 않았으면 모든 `visited`·`wished`는 `false`(v5: `wished`는 내가 찜한 여행지)
- (v6) `items`·`similar`의 각 항목에는 PlaceSummary 필드에 더해 `cost`가 있다. 여행지 상세(`GET /api/places/:id`)의 `cost`와 같은 값·형식(`perPerson`·`stay`·`missing`·`priceDate`, 숨긴 맛집·숙소 제외, 계산 규칙은 `db/schema.md` "3. 계산 규칙"). 다른 API의 PlaceSummary(찜·`nearby`)에는 없다
- (v6) 화면의 예산 필터는 서버에 보내지 않고 화면에서 거른다. 1인 1박 예산 = `perPerson.min` + `stay.min` ÷ 2(2인 1실로 가정, 원 단위 버림). 구간은 10만 원 이하 / 10만 원 초과 30만 원 이하 / 30만 원 초과. `missing`에 `"food"`나 `"stay"`가 있으면 예산을 알 수 없으므로 예산 구간을 고르면 빠진다(입장료만 빠졌으면 0으로 계산한 값을 쓴다)
- (v7) `items`·`similar`의 각 항목에는 `lat`·`lng`(숫자, 여행지 상세 `place.lat`·`lng`와 같은 값)도 있다. 화면의 "지도로 보기"용. 다른 API의 PlaceSummary(찜·`nearby`)에는 없다
실패: 400 `VALIDATION_ERROR`

### GET /api/places/:id

응답 200:
```json
{
  "data": {
    "place": {
      "id": "126508", "name": "여행지 이름", "summary": "한 줄 소개", "description": "상세 소개",
      "region": "gangwon", "address": "...", "lat": 37.7519, "lng": 128.8761,
      "hours": "09:00-18:00", "tel": "033-000-0000", "fee": 0, "image": "https://...",
      "images": ["https://...", "https://..."],
      "ages": ["20s"], "purposes": ["photo"], "companions": ["couple"], "priceDate": "2026-12-01"
    },
    "restaurants": [ { "...": "Restaurant" } ],
    "stays": [ { "...": "Stay" } ],
    "nearby": [ { "...": "PlaceSummary + distanceKm" } ],
    "cost": {
      "perPerson": { "min": 27000, "max": 39000 },
      "stay": { "min": 80000, "max": 150000 },
      "missing": [], "priceDate": "2026-12-01"
    },
    "reviews": [ { "...": "Review" } ],
    "visited": false,
    "wished": false,
    "crowd": [ { "date": "2026-12-02", "rate": 63.5 } ]
  }
}
```
- `restaurants`·`stays`는 `distanceKm` 가까운 순
- `nearby`는 PlaceSummary에 `distanceKm`가 더해진 형태, `score`는 `0`. 직선거리 50km 이내 최대 3곳이며, 없으면 `[]`
- `reviews`는 이 여행지의 추천 글(`isPublic: true`이고 `isHiddenByAdmin: false`, 차단 회원 것 제외), 최신순 최대 20개
- `restaurants`·`stays`는 `isHidden: true`인 것을 빼고, 각 항목의 `blogLinks`는 관리자가 연결한 글 최신순 최대 3개(없으면 `[]`)
- (v5) `wished`: 로그인한 사용자가 찜했으면 `true`, 아니면 `false`. `crowd`: 이 여행지의 혼잡도 예측(관광공사 "관광지 집중률", 0~100, 클수록 붐빔) 중 **오늘(한국 시간)부터 7일**(오늘 포함, 오늘~오늘+6일 중 데이터가 있는 날, 최대 7개), 날짜순. 데이터가 없으면 `[]`(화면은 섹션을 숨김)
- `cost.perPerson`은 1인 비용(입장료 + 식사 3끼), `cost.stay`는 숙소 1박 **객실** 요금(숙소 가격이 없으면 `null`). 계산 규칙은 `db/schema.md` "3. 계산 규칙"
실패: 404 `NOT_FOUND`

### GET /api/records/me

응답 200:
```json
{ "data": { "items": [ { "...": "Record", "place": { "id": "126508", "name": "여행지 이름", "region": "gangwon", "image": "https://..." } } ] } }
```
최신 방문일 순. 직접 적은 여행지(`placeId: null`)는 `place: null`.

### POST /api/records

요청:
```json
{ "placeId": "126508", "visitedAt": "2026-11-20", "rating": 5, "text": "후기 내용",
  "images": [{ "url": "https://res.cloudinary.com/<cloudName>/image/upload/v1/travel-guide/records/abc.webp", "publicId": "travel-guide/records/abc" }],
  "isPublic": true }
```
검증: `placeId`가 문자열이면 places에 있고 숨기지 않은 여행지여야 하고(서버가 `placeName`·`region`을 채움), 키가 없거나 `null`이면 `placeName` 2~50자·`region` 코드 필수. title 50자 이하, visitedAt 날짜 형식·오늘 이후 금지, rating 정수 1~5, text 3,000자 이하, images 20개 이하(각 url이 `https://res.cloudinary.com/<CLOUDINARY_CLOUD_NAME>/image/upload/`로 시작하고 publicId가 `travel-guide/records/`로 시작), restaurants 5개·stays 3개 이하(각 name 1~50자, url은 null 또는 `https://` 500자 이하), isPublic boolean. (v5) expenses 20개 이하(없으면 `[]`), 각 항목 `{ category, amount }`: category는 `expenseCategory` 코드, amount는 0~10,000,000 정수(원, 함께 간 사람 전체 금액). 1시간 20건 제한(429).
응답 201: `{ "data": { "record": { ...Record } } }`
실패: 400, 401, 403(차단), 404(placeId가 없거나 숨긴 여행지), 429

### PUT /api/records/:id

요청: POST와 같다. 보낸 필드만 바꾼다(`placeId`를 바꾸면 `placeName`·`region`도 다시 채움, `null`로 바꾸면 `placeName`·`region` 필수).
응답 200: `{ "data": { "record": { ...Record } } }`
실패: 400, 401, 403 `FORBIDDEN`, 404

### DELETE /api/records/:id

응답 200: `{ "data": { "id": "6751..." } }`
실패: 401, 403, 404

### POST /api/uploads/signature

요청 본문 없음. 사진 한 장을 올릴 때마다 새로 받는다.
응답 200:
```json
{ "data": { "cloudName": "demo", "apiKey": "123456789012345", "timestamp": 1764580000,
  "signature": "a1b2c3...", "folder": "travel-guide/records", "allowedFormats": "jpg,png,webp" } }
```
화면은 이 값으로 `https://api.cloudinary.com/v1_1/<cloudName>/image/upload`에 `file`, `api_key`, `timestamp`, `signature`, `folder`, `allowed_formats`를 form-data로 보낸다. 응답의 `secure_url` → `url`, `public_id` → `publicId`로 기록에 넣는다.

## 4. 추천 글 코너·관리자 (v4)

권한의 원본은 `db/schema.md` "2-1. 누가 무엇을 쓰나". 관리자 API는 모두 `role: "admin"`이 아니면 403 `FORBIDDEN`.

### 추천 글 코너 (공개 앨범)

- `GET /api/records/public?region=&page=`: 추천 글(`isPublic && !isHiddenByAdmin`, 숨긴 여행지에 연결된 것·차단 회원 것 제외) 최신순 20개씩. `page` 기본 1(1 이상 정수), `region`은 없거나 `region` 코드(틀리면 400). 우리 목록에 없는 여행지의 글도 포함
  → `{ "data": { "items": [Review], "page": 1, "hasMore": false } }`
- `GET /api/records/:id`: 본인 앨범이면 Record(비공개 포함), 남의 것은 추천 글일 때만 Review(목록과 같은 기준: 숨긴 여행지에 연결된 것·차단 회원 것은 남에게 404), 관리자는 숨긴 공개 앨범도 Review로 본다. 그 밖(남의 비공개 등)은 404
  → `{ "data": { "record": Record 또는 Review, "isMine": true } }`
- 앨범 만들기·고치기·지우기는 3절 `POST·PUT·DELETE /api/records`

### 관리자 (`/api/admin/...`, 프론트 함수는 `frontend/src/api/admin.js`)

관리용 객체(2절 객체에 관리용 필드를 더한 것):

```jsonc
// AdminPlace = GET /api/places/:id 의 place + 아래
{ "...": "place", "restaurantIds": ["2788211"], "stayIds": ["142785"], "isHidden": false, "source": "tourapi" }
// AdminRestaurant / AdminStay = Restaurant / Stay(distanceKm·blogLinks 없음) + 아래
{ "...": "Restaurant 또는 Stay", "isHidden": false, "source": "manual" }
// AdminBlogLink
{ "id": "6752...", "targetType": "restaurant", "targetId": "2788211", "url": "https://blog.naver.com/...", "title": "블로그 글 제목", "createdAt": "2026-11-21T10:00:00.000Z" }
// AdminRecord = Review + 아래
{ "...": "Review", "isHiddenByAdmin": false, "user": { "id": "6750...", "nickname": "여행자", "isBlocked": false } }
// AdminUser
{ "id": "6750...", "email": "user@example.com", "nickname": "여행자", "ageGroup": "20s", "role": "user", "isBlocked": false, "createdAt": "2026-11-21T10:00:00.000Z" }
```

| 메서드 | 주소 | 프론트 함수 | 요청 | 응답 `data` |
| --- | --- | --- | --- | --- |
| GET | `/api/admin/places` | `getAdminPlaces()` | | `{ items: [AdminPlace] }`(숨긴 것 포함, 이름순) |
| POST | `/api/admin/places` | `createAdminPlace(body)` | `{ region, name, summary, description, address, lat, lng, ages, purposes, companions, hours?, tel?, fee?, image?, images?, restaurantIds?, stayIds?, priceDate? }` | 201 `{ place: AdminPlace }` |
| PUT | `/api/admin/places/:id` | `updateAdminPlace(id, body)` | 위 필드 중 보낸 것 + `isHidden`(`_id`·`source`·`region`은 못 바꿈) | `{ place: AdminPlace }` |
| GET | `/api/admin/restaurants` · `/api/admin/stays` | `getAdminRestaurants()` · `getAdminStays()` | | `{ items: [AdminRestaurant] }` · `{ items: [AdminStay] }` |
| POST | `/api/admin/restaurants` · `/api/admin/stays` | `createAdminRestaurant(body)` · `createAdminStay(body)` | `{ region, placeId?, name, address, lat, lng, menu?, priceMin?, priceMax?, tel?, image?, images? }`(숙소는 `menu` 대신 `type` 필수). `region`은 id(`manual-<region>-NN`)를 만드는 데만 쓰고 저장하지 않는다(맛집·숙소에는 `region` 필드가 없음). `placeId`를 주면 그 여행지의 `restaurantIds`·`stayIds` 끝에 붙인다(없거나 숨긴 여행지면 404) | 201 `{ restaurant }` · `{ stay }` |
| PUT | `/api/admin/restaurants/:id` · `/api/admin/stays/:id` | `updateAdminRestaurant(id, body)` · `updateAdminStay(id, body)` | 보낸 필드만 + `isHidden` | `{ restaurant }` · `{ stay }` |
| GET | `/api/admin/blog-links?targetType=&targetId=` | `getAdminBlogLinks(params)` | 둘 다 필수 | `{ items: [AdminBlogLink] }`(최신순) |
| POST | `/api/admin/blog-links` | `createAdminBlogLink(body)` | `{ targetType, targetId, url, title }` | 201 `{ blogLink: AdminBlogLink }`. 대상이 없으면 404, 같은 주소면 409 `DUPLICATE` |
| DELETE | `/api/admin/blog-links/:id` | `deleteAdminBlogLink(id)` | | `{ id }` |
| GET | `/api/admin/records?hidden=` | `getAdminRecords(params)` | `hidden`: 없으면 전부, `true`면 숨긴 것만 | `{ items: [AdminRecord], page, hasMore }`(공개 앨범만, 최신순 20개씩, `page` 쿼리) |
| PATCH | `/api/admin/records/:id` | `updateAdminRecord(id, body)` | `{ isHiddenByAdmin?, placeId? }`. `placeId`는 직접 입력 앨범(`placeId: null`)을 공식 여행지에 연결할 때만(이미 연결된 앨범이면 400, 없거나 숨긴 여행지면 404). 서버가 `placeName`·`region`을 그 여행지 값으로 채움 | `{ record: AdminRecord }`. 비공개 앨범은 404 |
| GET | `/api/admin/users` | `getAdminUsers()` | | `{ items: [AdminUser] }`(가입순) |
| PATCH | `/api/admin/users/:id` | `updateAdminUser(id, body)` | `{ isBlocked }` | `{ user: AdminUser }`. 자기 자신이면 400 `VALIDATION_ERROR` "자기 계정은 막을 수 없습니다" |

- 직접 입력 id: `manual-<지역코드>-<두 자리 번호>`(예: `manual-jeju-03`, `db/scripts/lib/validate.js`와 같은 형식). 같은 컬렉션에서 같은 지역 번호를 **숫자로** 읽어 가장 큰 값 + 1. 99를 넘으면 400
- 관리자가 만든 문서는 `source: "manual"`, `images` 기본 `[]`, `isHidden: false`
- 검증은 `db/schema.md` 해당 컬렉션 규칙 그대로(태그 1개 이상, `priceMin <= priceMax`, `summary` 60자 이내 등)

## 5. 찜(가고 싶어요) (v5)

로그인 "필요"(3절 규칙 그대로: 차단 회원은 403). 찜 목록은 `users.wishPlaceIds`(`db/schema.md` v8)에 있다.

- `GET /api/wishes` → `{ "data": { "items": [PlaceSummary] } }`: 최근에 찜한 순. 숨긴 여행지는 뺀다. `score`는 `0`, `wished`는 모두 `true`, `visited`는 앨범 여부대로
- `PUT /api/wishes/:placeId` → `{ "data": { "placeId": "126508", "wished": true } }`: 먼저 여행지를 확인해 없거나 숨긴 여행지면 404 `NOT_FOUND`(이미 찜했어도). 이미 찜했으면 그대로 200(목록 끝으로 옮기지 않음). 새로 찜하는데 이미 100개면 400 `VALIDATION_ERROR` "찜은 100곳까지 할 수 있습니다"
- `DELETE /api/wishes/:placeId` → `{ "data": { "placeId": "126508", "wished": false } }`: 찜하지 않았어도 200
- 그 여행지로 앨범을 만들거나(`POST /api/records`에 `placeId`) 앨범을 그 여행지에 연결하면(`PUT /api/records/:id`의 `placeId`) 서버가 그 사용자의 찜에서 뺀다(가본 곳이 됨)

