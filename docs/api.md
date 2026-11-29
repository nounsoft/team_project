# API 명세 (프론트·백엔드 공통 약속)

이 문서가 API의 **단 하나의 원본**이다. 백엔드는 이 형식 그대로 응답하고, 프론트는 이 형식 그대로 읽는다. `frontend/src/mocks/`의 가짜 응답도 이 문서의 예시를 그대로 쓴다.
필드 이름과 코드 값은 `db/schema.md`를 따른다. 이 문서를 바꿀 때는 팀 채팅에 먼저 알리고, 프론트·백엔드가 같은 날 함께 고친다.

## 문서 버전

| 버전 | 날짜 | 바뀐 것 | 승인 |
| --- | --- | --- | --- |
| v1 | 2026-11-29 | 첫 작성 | (1일차 확정 시 승인자 기입) |
| v2 | 2026-11-29 | schema.md v2 반영: Restaurant·Stay에 `image`·`tel`, 여행지 상세에 `tel`, `cost`를 `perPerson`·`stay`로 나눔, `nearby` 50km 이내, 점수 만점 6 | DB 담당(1일차 확정 전) |
| v3 | 2026-11-29 | schema.md v4 반영: 여행지 상세·Restaurant·Stay에 `images`, Restaurant·Stay에 `blogLinks`, User에 `role`, 여행지 소개 코너(`/api/posts`), 블로그 링크 제안(`/api/blog-links`), 관리자 API(`/api/admin/...`, 4절), 업로드 서명에 `kind` | DB 담당·팀장(팀원 합류 전). 4절 상세 요청·응답은 백엔드 담당이 합류 후 확인 |

- 계약 변경 PR마다 이 표에 한 줄을 추가하고 버전을 올린다(v1 → v2). 4일차 이후에는 필드 추가만 가능하다.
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
| 409 | `DUPLICATE` | 같은 맛집·숙소에 같은 블로그 주소가 이미 있음 |
| 429 | `TOO_MANY_REQUESTS` | 로그인·가입 시도, 소개 글·블로그 링크 작성이 너무 많음 |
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
  "score": 6, "visited": false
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

// Review (공개 기록을 후기로 보여줄 때. 이메일·userId는 넣지 않음)
{ "id": "6751...", "nickname": "여행자", "rating": 5, "text": "후기 내용",
  "images": [{ "url": "https://res.cloudinary.com/...", "publicId": "travel-guide/records/abc" }],
  "visitedAt": "2026-11-20", "createdAt": "2026-11-21T10:00:00.000Z" }

// Record (내 기록)
{ "id": "6751...", "placeId": "126508", "visitedAt": "2026-11-20", "rating": 5, "text": "후기 내용",
  "images": [{ "url": "https://res.cloudinary.com/...", "publicId": "travel-guide/records/abc" }],
  "isPublic": true, "expenses": [],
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
| GET | `/api/places/:id` | 선택 | `places.js` → `getPlace(id)` |
| GET | `/api/records/me` | 필요 | `records.js` → `getMyRecords()` |
| POST | `/api/records` | 필요 | `records.js` → `createRecord(body)` |
| PUT | `/api/records/:id` | 필요 | `records.js` → `updateRecord(id, body)` |
| DELETE | `/api/records/:id` | 필요 | `records.js` → `deleteRecord(id)` |
| POST | `/api/uploads/signature` | 필요 | `records.js` → `getUploadSignature(kind)` |
| GET | `/api/posts?region=&page=` | - | `posts.js` → `getPosts(params)` |
| GET | `/api/posts/me` | 필요 | `posts.js` → `getMyPosts()` |
| GET | `/api/posts/:id` | 선택 | `posts.js` → `getPost(id)` |
| POST | `/api/posts` | 필요 | `posts.js` → `createPost(body)` |
| PUT | `/api/posts/:id` | 필요 | `posts.js` → `updatePost(id, body)` |
| DELETE | `/api/posts/:id` | 필요 | `posts.js` → `deletePost(id)` |
| POST | `/api/blog-links` | 필요 | `blogLinks.js` → `createBlogLink(body)` |
| (관리자) | `/api/admin/...` 4절 | 관리자 | `admin.js` |

"선택" = 토큰이 있으면 사용자 정보를 반영하고(가본 곳 표시·제외), 없어도 동작한다. 토큰이 잘못됐으면 없는 것처럼 처리한다.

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
실패: 401 `INVALID_CREDENTIALS`, 429

### GET /api/auth/me

응답 200: `{ "data": { "user": { ...User } } }`
실패: 401 `UNAUTHORIZED`

### GET /api/places/recommend

쿼리: `age`(필수, ageGroup 코드), `purpose`(필수, purpose 코드), `companion`(선택, companion 코드), `includeVisited`(선택, `"true"`일 때만 가본 곳 포함)
예: `/api/places/recommend?age=20s&purpose=photo&companion=couple`
응답 200:
```json
{ "data": { "items": [ { "...": "PlaceSummary" } ], "similar": [ { "...": "PlaceSummary" } ] } }
```
- `items`·`similar`를 만드는 규칙은 `db/schema.md` "3. 계산 규칙"
- 로그인하지 않았으면 모든 `visited`는 `false`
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
    "visited": false
  }
}
```
- `restaurants`·`stays`는 `distanceKm` 가까운 순
- `nearby`는 PlaceSummary에 `distanceKm`가 더해진 형태, `score`는 `0`. 직선거리 50km 이내 최대 3곳이며, 없으면 `[]`
- `reviews`는 `isPublic: true`인 기록만, 최신순 최대 20개
- `cost.perPerson`은 1인 비용(입장료 + 식사 3끼), `cost.stay`는 숙소 1박 **객실** 요금(숙소 가격이 없으면 `null`). 계산 규칙은 `db/schema.md` "3. 계산 규칙"
실패: 404 `NOT_FOUND`

### GET /api/records/me

응답 200:
```json
{ "data": { "items": [ { "...": "Record", "place": { "id": "126508", "name": "여행지 이름", "region": "gangwon", "image": "https://..." } } ] } }
```
최신 방문일 순.

### POST /api/records

요청:
```json
{ "placeId": "126508", "visitedAt": "2026-11-20", "rating": 5, "text": "후기 내용",
  "images": [{ "url": "https://res.cloudinary.com/<cloudName>/image/upload/v1/travel-guide/records/abc.webp", "publicId": "travel-guide/records/abc" }],
  "isPublic": true }
```
검증: placeId 존재, visitedAt 날짜 형식·오늘 이후 금지, rating 정수 1~5, text 1,000자 이하, images 5개 이하, 각 url이 `https://res.cloudinary.com/<CLOUDINARY_CLOUD_NAME>/image/upload/`로 시작하고 publicId가 `travel-guide/records/`로 시작, isPublic boolean. `expenses`는 시간 남으면 추가.
응답 201: `{ "data": { "record": { ...Record } } }`
실패: 400, 401, 404(placeId 없음)

### PUT /api/records/:id

요청: POST와 같되 `placeId`는 바꿀 수 없음(보내도 무시). 보낸 필드만 바꾼다.
응답 200: `{ "data": { "record": { ...Record } } }`
실패: 400, 401, 403 `FORBIDDEN`, 404

### DELETE /api/records/:id

응답 200: `{ "data": { "id": "6751..." } }`
실패: 401, 403, 404

### POST /api/uploads/signature

요청: `{ "kind": "records" }` 또는 `{ "kind": "posts" }`(없으면 `records`). 사진 한 장을 올릴 때마다 새로 받는다. 응답의 `folder`는 `travel-guide/<kind>`.
응답 200:
```json
{ "data": { "cloudName": "demo", "apiKey": "123456789012345", "timestamp": 1764580000,
  "signature": "a1b2c3...", "folder": "travel-guide/records", "allowedFormats": "jpg,png,webp" } }
```
화면은 이 값으로 `https://api.cloudinary.com/v1_1/<cloudName>/image/upload`에 `file`, `api_key`, `timestamp`, `signature`, `folder`, `allowed_formats`를 form-data로 보낸다. 응답의 `secure_url` → `url`, `public_id` → `publicId`로 기록에 넣는다.

## 4. 여행지 소개 코너·블로그 링크·관리자 (v3)

권한의 원본은 `db/schema.md` "2-1. 누가 무엇을 쓰나". 관리자 API는 모두 `role: "admin"`이 아니면 403 `FORBIDDEN`.

### 여행지 소개 코너 (`/api/posts`)

```jsonc
// Post
{ "id": "6753...", "title": "가을 단풍 명소", "placeName": "내장산", "region": "jeonbuk", "placeId": null,
  "text": "소개 글", "images": [{ "url": "https://res.cloudinary.com/...", "publicId": "travel-guide/posts/abc" }],
  "nickname": "여행자", "isMine": false, "createdAt": "2026-11-21T10:00:00.000Z", "updatedAt": "2026-11-21T10:00:00.000Z" }
```

- `GET /api/posts?region=&page=`: 숨기지 않은 글 최신순 20개씩 → `{ "data": { "items": [Post], "page": 1, "hasMore": false } }`
- `GET /api/posts/me`: 내 글(숨겨진 것 포함, `isHidden` 필드 포함) → `{ "data": { "items": [Post] } }`
- `GET /api/posts/:id`: 숨긴 글은 작성자·관리자가 아니면 404
- `POST /api/posts` 요청 `{ title, placeName, region, placeId?, text, images }` → 201 `{ "data": Post }`. 검증: schema.md posts 규칙, images는 기록과 같은 방식(`travel-guide/posts/`). 1시간 20건 제한(429)
- `PUT /api/posts/:id`(본인, 보낸 필드만) / `DELETE /api/posts/:id`(본인 또는 관리자) → `{ "data": { "id": "..." } }`

### 블로그 링크 제안 (`/api/blog-links`)

- `POST /api/blog-links` 요청 `{ targetType: "restaurant" | "stay", targetId, url, title }` → 201 `{ "data": { "id": "...", "status": "pending" } }`(관리자가 부르면 `approved`). 같은 대상·같은 주소면 409 `DUPLICATE`. 1시간 20건 제한
- 승인된 링크는 `GET /api/places/:id`의 각 Restaurant·Stay `blogLinks`에 최신순 최대 3개로 나간다

### 관리자 (`/api/admin/...`, 프론트 함수는 `admin.js`)

| 메서드 | 주소 | 하는 일 |
| --- | --- | --- |
| GET | `/api/admin/places` · `/restaurants` · `/stays` | 숨긴 것 포함 전체 목록(`isHidden` 필드 포함) |
| POST | `/api/admin/places` · `/restaurants` · `/stays` | 직접 입력으로 새로 만들기. 여행지는 schema.md places 필수 필드 + `region`, 맛집·숙소는 필수 필드 + `region`(id 생성용) + 연결할 `placeId`. id는 서버가 `manual-<지역코드>-<다음 번호>`로 만든다 |
| PUT | `/api/admin/places/:id` · `/restaurants/:id` · `/stays/:id` | 보낸 필드만 수정(태그·소개·가격·`restaurantIds`·`stayIds`·`isHidden` 등). `_id`·`source`는 못 바꿈 |
| GET | `/api/admin/blog-links?status=pending` | 블로그 링크 검토 목록 |
| PATCH | `/api/admin/blog-links/:id` | `{ status: "approved" \| "rejected" }` |
| DELETE | `/api/admin/blog-links/:id` | 삭제 |
| GET | `/api/admin/posts` | 숨긴 것 포함 글 목록 |
| PATCH | `/api/admin/posts/:id` | `{ isHidden: true \| false }` |
| GET | `/api/admin/reviews` | 공개 기록 목록(`isHiddenByAdmin` 포함) |
| PATCH | `/api/admin/records/:id` | `{ isHiddenByAdmin: true \| false }` |
| GET | `/api/admin/users` | 회원 목록(이메일·닉네임·`role`·`isBlocked`, `passwordHash` 제외) |
| PATCH | `/api/admin/users/:id` | `{ isBlocked: true \| false }`(자기 자신은 못 막음) |

응답은 `{ "data": ... }`, 목록은 `{ "data": { "items": [...] } }`. 각 항목 모양은 2절 공통 객체 + 관리용 필드(`isHidden`, `status`, `isHiddenByAdmin`, `isBlocked`).
