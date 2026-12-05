# backend/AGENTS.md (백엔드 담당 폴더)

> **작업 전에 읽을 파일 (모두 연 뒤에 코드를 쓴다)**
> 1. `../AGENTS.md`: 공통 규칙(담당 범위, 이름 규칙, 동시 작업·계약 변경 절차, 환경 변수, 발급 목록)
> 2. `../docs/api.md`: 응답 형식의 원본. 주소·필드 이름·오류 코드를 **글자 그대로** 따른다
> 3. `../db/schema.md`: 컬렉션·필드·인덱스(→ `src/models/`), 코드 값(→ `src/constants/codes.js` 원본), 계산 규칙(→ `src/utils/`)
> 4. 이 파일
>
> 충돌하면 `docs/api.md` → `db/schema.md` → 이 파일 순서로 따른다. 이 폴더 밖의 파일은 고치지 않는다(읽기만). `docs/api.md`는 계약 변경 PR로만 고친다.

## 1. 맡은 일

Express 서버, 로그인(JWT), `docs/api.md`의 API 전부, 점수·거리·예상 비용 계산과 테스트, Cloudinary 업로드 서명, 보안 대책, 클라우드타입 배포(서브 디렉토리 `backend`, 개발·시연 서비스 2개, 4-1절).

**데이터 쓰기 범위:** 원본은 `db/schema.md` 2-1절. `users`·`records`는 회원 API와 관리자 API, `places`·`restaurants`·`stays`·`blogLinks`는 **관리자 API(`requireAdmin`)에서만** 쓴다. 관리자 라우트 밖에서 `Place.create`·`updateOne` 같은 쓰기 코드가 있으면 버그다. `users.role`은 어디서도 바꾸지 않는다(DB 스크립트 몫).

## 1-1. 발급·가입 (11/30 월 오전, 백엔드 담당)

| 서비스 | 받는 것 | 넣는 곳 |
| --- | --- | --- |
| Cloudinary | 무료 가입 → 대시보드의 Cloud name, API Key, API Secret | `backend/.env` + 클라우드타입 두 서비스: `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` |
| 클라우드타입 | GitHub로 로그인 → 저장소 연결 → 서비스 2개(`travel-api-dev`, `travel-api`), 서브 디렉토리 `backend` | 서버 환경 변수를 등록하는 곳(4-1절) |
| (직접 생성) | `JWT_SECRET`: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`. 내 컴퓨터용·`travel-api-dev`용·`travel-api`용 모두 다르게 | `backend/.env` + 클라우드타입 |
| (DB 담당에게 받음) | `MONGODB_URI`: 내 컴퓨터는 `dev_be` 계정(travel_dev), 개발 서버는 `app_dev` 계정(travel_dev), 시연 서버는 `app_prod` 계정(travel_prod) | `backend/.env` / `travel-api-dev` / `travel-api` |
| 아고다 파트너스·마이리얼트립 파트너 (선택) | 숙소 제휴 링크 | 승인 후 결정. 키를 받게 되면 계약 변경 PR로 이름을 정한다 |

클라우드타입 서비스별 환경 변수와 설정값은 4-1절에 있다.

- **`TOURAPI_KEY`는 받지도, 넣지도 않는다.** 여행지 데이터는 `db/` 스크립트가 미리 DB에 넣고, 서버는 DB만 읽는다.
- 비밀 값은 팀 비밀 메모에만. 코드·커밋·채팅·PR 설명에 쓰지 않는다.

## 2. 사용 패키지 (이 외에 추가하면 PR에 이유를 적는다)

버전은 최상위 `AGENTS.md` "기술 스택 버전" 표가 원본이다. `package.json`에 정확한 버전으로 적는다.

| 패키지 | 버전 |
| --- | --- |
| `express` | 5.3.0 (Express 5: `async` 핸들러 오류가 자동으로 `errorHandler`로 넘어감. 감싸기 라이브러리 쓰지 않음) |
| `mongoose` | 9.13.1 |
| `bcryptjs` | 3.0.3 |
| `jsonwebtoken` | 9.0.3 |
| `cors` | 2.8.6 |
| `express-rate-limit` | 8.7.5 |
| `cloudinary` | 2.11.0 (`import { v2 as cloudinary } from 'cloudinary'`) |
| 개발용 `vitest` | 5.1.2 |

`dotenv`는 쓰지 않는다. `.env`는 Node의 `--env-file-if-exists=.env`로 읽는다(클라우드타입은 설정 화면의 환경 변수를 직접 넣어 줌).
`package.json`에 `"engines": { "node": "24.x" }`. 같은 폴더에 `.npmrc`(`save-exact=true`, `engine-strict=true`). 패키지를 설치하거나 바꾼 뒤에는 최상위에서 `npm run check:versions`.

- 비밀번호 해시는 **`bcryptjs`** (네이티브 빌드가 필요한 `bcrypt` 대신. Windows·클라우드타입에서 설치 문제가 없고 `db/` 스크립트와 같은 패키지)
- 입력 검증은 별도 라이브러리 없이 `src/middleware/validate.js`에 직접 쓴다.

`package.json`: `"type": "module"`, scripts: `dev`(`node --watch --env-file-if-exists=.env src/index.js`), `start`(`node --env-file-if-exists=.env src/index.js`), `test`(`vitest run`). 린트는 최상위에서 `npm run lint`(이 폴더에 ESLint를 설치하지 않음)

## 3. 폴더와 파일 (이 이름 그대로 만든다)

```text
backend/
├── package.json
├── .env.example        MONGODB_URI= / JWT_SECRET= / JWT_EXPIRES_IN=1d / CLIENT_URL=http://localhost:5173 / CLIENT_URL_PATTERN= / CLOUDINARY_CLOUD_NAME= / CLOUDINARY_API_KEY= / CLOUDINARY_API_SECRET= / PORT=4000
├── src/
│   ├── app.js          Express 앱 생성·설정 후 export default app (listen 하지 않음)
│   ├── index.js        서버 시작: await connectDB() → app.listen(process.env.PORT || 4000). 로컬·클라우드타입 모두 이 파일로 실행
│   ├── db.js           connectDB() (4절)
│   ├── constants/
│   │   └── codes.js    db/schema.md "codes.js 원본"을 그대로 복사 (직접 수정 금지)
│   ├── models/         User.js, Place.js, Restaurant.js, Stay.js, Record.js(여행 앨범), BlogLink.js (5절)
│   ├── routes/         auth.js, places.js, records.js(앨범·추천 글), uploads.js, admin.js, wishes.js(찜, api v5) (7절)
│   ├── middleware/
│   │   ├── auth.js     requireAuth, optionalAuth, requireAdmin (6절)
│   │   ├── validate.js 검증 함수 (8절)
│   │   └── rateLimit.js authLimiter, writeLimiter(앨범 작성 1시간 20건)
│   └── utils/
│       ├── errors.js   ApiError, notFound, errorHandler (6절)
│       ├── serialize.js toUser, toPlaceSummary, toPlaceDetail, toRestaurant, toStay, toRecord, toReview (5절)
│       ├── score.js    scorePlace, recommend (9절)
│       ├── distance.js haversineKm (9절)
│       ├── cost.js     estimateCost (9절)
│       └── date.js     todayKst, toDateString, fromDateString
└── tests/              score.test.js, distance.test.js, cost.test.js, validate.test.js
```

## 4. 앱 설정 (`src/app.js`, `src/db.js`)

순서 그대로:
1. `mongoose.set('strictQuery', true)`, `mongoose.set('sanitizeFilter', true)` (NoSQL 인젝션 방지)
2. `cors({ origin })`: `CLIENT_URL`을 쉼표로 나눈 목록에 있거나, `CLIENT_URL_PATTERN`(있을 때만) 정규식에 맞는 주소만 허용
3. `express.json({ limit: '100kb' })`
4. `app.set('trust proxy', 1)` (클라우드타입 프록시 뒤에서도 사용자 실제 IP로 로그인 시도 제한을 세기 위해)
5. 라우터: `/api/health`, `/api/auth`(가입·로그인 라우트에만 `authLimiter`), `/api/places`, `/api/records`, `/api/uploads`, `/api/admin`
6. `notFound` → `errorHandler` (항상 마지막)

`connectDB()`: 서버가 켜질 때 `src/index.js`에서 한 번 연결한 뒤 `listen` 한다. 연결에 실패하면 로그를 남기고 프로세스를 끝내서(클라우드타입이 다시 띄움) 반쯤 켜진 서버가 되지 않게 한다. 테스트는 `app.js`의 순수 함수만 쓰므로 DB 연결이 필요 없다.

```js
let cached = globalThis.__mongoose ?? (globalThis.__mongoose = { conn: null, promise: null });
export async function connectDB() {
  if (cached.conn) return cached.conn;
  cached.promise ??= mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
  cached.conn = await cached.promise;
  return cached.conn;
}
```

## 4-1. 클라우드타입 배포

서비스를 2개 만든다(무료 플랜은 서비스 4개까지). 둘 다 같은 저장소, 서브 디렉토리 `backend`.

| 서비스 | 용도 | DB | `CLIENT_URL` | `CLIENT_URL_PATTERN` | 배포 시점 |
| --- | --- | --- | --- | --- | --- |
| `travel-api-dev` | 개발·Vercel 미리보기용 | `app_dev` 계정 → `travel_dev` | `http://localhost:5173` | `^https://team-project-[a-z0-9-]+\.vercel\.app$` | 11/30(월)부터. `main`에 합칠 때마다 |
| `travel-api` | 시연(Vercel Production)용 | `app_prod` 계정 → `travel_prod` | Vercel 화면 Production 주소 + `main` 보조 주소(`https://team-project-silk.vercel.app,https://team-project-git-main-kyungmin-36d9.vercel.app`, 12/5) | 넣지 않음 | 12/2(수)부터. 시연 버전이 확정될 때만 |

공통 설정:

| 항목 | 값 |
| --- | --- |
| 서브 디렉토리 | `backend` |
| Node 버전 | 24 (없으면 아래 "Node 24가 없을 때") |
| Install / Start Command | `npm ci` / `npm start` |
| 포트 | `4000`. 환경 변수에도 `PORT=4000`을 넣는다(문서마다 기본값 설명이 달라 둘 다 명시) |
| Healthz(헬스체크 경로) | `/api/health` (2XX를 돌려줘야 배포가 진행됨) |
| 업데이트 방식 | Rolling Update |
| 환경 변수 | `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN=1d`, `CLIENT_URL`, (`travel-api-dev`만) `CLIENT_URL_PATTERN`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `PORT=4000`. 두 서비스의 `JWT_SECRET`은 서로 다르게 |

11/30(월) 오전에 확인할 것:
- **Node 24 선택 가능 여부.** 공식 문서에는 20까지만 적혀 있다. 24가 있으면 24.
- **Node 24가 없을 때:** ① 클라우드타입이 Dockerfile 배포를 지원하면 `backend/Dockerfile`(`FROM node:24-alpine`, `npm ci --omit=dev`, `CMD ["npm","start"]`)로 배포한다(이 폴더 안의 일이라 계약 변경 아님). ② 그것도 안 되면 22를 고르고, `backend/package.json`의 `engines`를 `22.x`로 바꾸는 PR을 올린다(팀장 승인, `scripts/check-versions.mjs`의 Node 기준도 백엔드만 22로 함께 수정). **20은 쓰지 않는다**(2026-04 지원 종료, Vitest 5는 22.12 이상 필요).
- **push 하면 자동 배포되는지.** 안 되면 `travel-api-dev`는 PR을 합친 뒤 콘솔에서 직접 "배포"를 누른다(하루 1~2회 몰아서).

무료 플랜이라 생기는 제약:
- **매일 1회 자동 중지, 예고 없는 중단 가능.** 화면은 네트워크 오류를 "다시 시도"로 처리한다. 시연 직전에 `/api/health`로 살아 있는지 확인하고, 시연 영상을 준비한다. 시연 기간(12/2 수~12/6 일)에 Hobby(유료)로 바꿀지는 팀이 정한다.
- **디스크는 임시**라 언제든 지워질 수 있다. 서버에 파일을 저장하지 않는다(사진은 Cloudinary).
- **메모리 1GB, 대역폭 10Mbps.** 사진을 서버로 받지 않는 지금 구조를 유지한다.
- **고정 바깥 IP가 문서에서 확인되지 않음.** 그래서 Atlas Network Access는 `0.0.0.0/0`(`db/AGENTS.md` 10절).

## 5. 모델과 응답 변환

`db/schema.md`가 바뀌면(맨 위 "문서 버전" 확인) 그 문서의 "이 문서를 바꿀 때 함께 확인할 곳" 표에서 `backend/`에 해당하는 줄을 모두 반영한다. 모델은 스키마 문서와 **같은 날** 고친다.

**모델:** `db/schema.md` "2. 컬렉션" 표를 그대로 옮긴다.
- 모든 스키마에 `{ collection: '<schema.md의 이름>', timestamps: true }`를 **명시**한다(Mongoose 자동 복수형에 맡기지 않음).
- `places`·`restaurants`·`stays`는 `_id: { type: String }`. `users`·`records`·`blogLinks`는 기본 ObjectId.
- 컬렉션 이름은 모델마다 `collection` 옵션으로 schema.md와 똑같이 적는다(특히 `BlogLink` → `collection: 'blogLinks'`. 안 적으면 Mongoose가 `bloglinks`로 만든다).
- `User.passwordHash`는 `select: false`. 로그인 때만 `.select('+passwordHash')`.
- 코드 값 필드는 `enum: Object.keys(PURPOSES)`처럼 `constants/codes.js`에서 가져온다.
- 인덱스는 `schema.md`에 적힌 것만 모델에 선언한다.

**응답 변환 (`utils/serialize.js`)**: 라우트는 Mongoose 문서를 그대로 `res.json` 하지 않는다. 반드시 아래 함수로 `docs/api.md` 모양을 만든다.

| 함수 | 돌려주는 모양 (`docs/api.md` "2. 공통 객체") |
| --- | --- |
| `toUser(user)` | User. `passwordHash`, `agreedAt`, 시각 필드 제외 |
| `toPlaceSummary(place, { score = 0, visited = false, distanceKm })` | PlaceSummary. `distanceKm`는 값이 있을 때만 |
| `toPlaceDetail(place)` | GET /api/places/:id의 `place` |
| `toRestaurant(r, distanceKm)`, `toStay(s, distanceKm)` | Restaurant, Stay |
| `toRecord(record)` | Record. `visitedAt`은 `"YYYY-MM-DD"` |
| `toReview(record, nickname)` | Review(추천 글). `userId`, 이메일 없음. 앨범의 `title`·`placeName`·`region`·`restaurants`·`stays` 포함 |
| `toAdminPlace`, `toAdminRestaurant`, `toAdminStay`, `toAdminBlogLink`, `toAdminRecord(record, user)`, `toAdminUser` | `docs/api.md` 4절 관리용 객체. `toAdminRecord`는 Review + `isHiddenByAdmin` + `user: { id, nickname, isBlocked }`, `toAdminUser`는 `passwordHash` 제외 |

공통: `_id` → `id`(문자열), `__v` 제거, 시각은 ISO 문자열.
모든 성공 응답은 `res.status(…).json({ data: … })`.

## 6. 로그인과 오류 처리

- 가입: 이메일은 `trim().toLowerCase()`, 비밀번호는 `bcryptjs.hash(password, 10)`, `agreedAt = new Date()`
- JWT: `jwt.sign({ sub: user.id, nickname }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN })`
- `requireAuth`: `Authorization: Bearer` 토큰 검증 후 **DB에서 사용자를 다시 읽어** `req.user = { id, nickname, role }`. 토큰이 없거나 틀리거나 사용자가 지워졌으면 `ApiError(401, 'UNAUTHORIZED', '로그인이 필요합니다')`, `isBlocked`면 `ApiError(403, 'FORBIDDEN', '이용이 제한된 계정입니다')`. 예외: `DELETE /api/records/:id`는 `requireAuth({ allowBlocked: true })`로 차단돼도 통과
- `requireAdmin`(requireAuth 뒤): DB에서 사용자를 다시 읽어 `role !== "admin"`이면 `ApiError(403, "FORBIDDEN", "관리자만 할 수 있습니다")`. 토큰 안의 값만 믿지 않는다
- 차단: 로그인 때 `isBlocked`면 403 `FORBIDDEN` "이용이 제한된 계정입니다"(비밀번호가 맞을 때만 알려 줌, 틀리면 `INVALID_CREDENTIALS`)
- `toUser`는 `role`을 포함한다(화면이 관리자 메뉴를 보여 주는 데 씀)
- `optionalAuth`: 토큰이 맞고 차단되지 않았으면 `req.user`, 아니면 `req.user = null`로 두고 계속 진행(오류 내지 않음). 화면은 로그인 "선택" API에도 토큰을 항상 붙인다.
- 로그인 실패는 이메일이 없든 비밀번호가 틀리든 똑같이 `ApiError(401, 'INVALID_CREDENTIALS', '이메일 또는 비밀번호가 올바르지 않습니다')`
- `authLimiter`: `POST /api/auth/signup`·`POST /api/auth/login`에만 15분당 IP별 20회(`GET /api/auth/me`는 페이지마다 불리므로 제외, `docs/api.md` 429). 초과 시 `TOO_MANY_REQUESTS`. (`trust proxy`가 있어야 사용자별 IP로 센다. 서버가 재시작되면 기록이 초기화되는 기본 방어용)

`utils/errors.js`:
```js
export class ApiError extends Error { constructor(status, code, message) { super(message); this.status = status; this.code = code; } }
// errorHandler: ApiError → { error: { code, message } }
//               Mongo 중복 키(err.code === 11000): email → 409 EMAIL_TAKEN '이미 가입된 이메일입니다',
//                 blogLinks(관리자) → 409 DUPLICATE '이미 등록된 글입니다'
//               Mongoose CastError → 404 NOT_FOUND
//               그 밖 → 500 SERVER_ERROR '잠시 후 다시 시도해 주세요' (서버 로그에만 err 출력, 응답에 stack 금지)
```
라우트 핸들러는 `async`로 쓰고 오류는 `throw`만 한다. Express 5가 자동으로 `errorHandler`로 넘긴다(`try/catch`로 감싸 `next(err)` 할 필요 없음).

## 7. 라우트별 동작 (`docs/api.md`와 함께 본다)

라우트 선언 순서: `records.js`는 `/me`·`/public`을 `/:id`보다, `places.js`는 `/recommend`·`/search`를 `/:id`보다 **먼저** 선언한다(뒤에 두면 `me`를 id로 읽어 404가 난다).

누가 무엇을 만들고·읽고·고치고·지우는지의 원본은 `db/schema.md` "2-1. 누가 무엇을 쓰나(CRUD)"다. 권한은 화면이 아니라 서버에서 매번 확인한다.

| 라우트 | 미들웨어 | 동작 |
| --- | --- | --- |
| `POST /api/auth/signup` | validate | 8절 검증 → User 생성(`role: "user"`, `isBlocked: false`) → `{ token, user }` 201 |
| `POST /api/auth/login` | validate | 이메일로 찾기(`+passwordHash`) → `bcryptjs.compare` → `{ token, user }` |
| `GET /api/auth/me` | requireAuth | `{ user }`. 사용자가 지워졌으면 401 |
| `GET /api/places/recommend` | optionalAuth, validate | `isHidden: false`인 places를 모두 읽어(최대 132곳 정도라 전부 읽어도 됨) `recommend()`로 `items`·`similar` 계산. 로그인 시 그 사용자의 records 중 `placeId`가 있는 것으로 `visited` 표시·제외. 각 항목에 `cost`(v6)·`lat`·`lng`(v7)를 붙인다 |
| `GET /api/places/search` | validate | `q`를 정규식 특수문자 이스케이프 후 이름 부분 일치(대소문자 무시), `isHidden: false`, 이름순 최대 20. **`/:id`보다 먼저 선언** |
| `GET /api/places/:id` | optionalAuth | place가 없거나 숨김이면 404. `restaurantIds`·`stayIds`로 맛집·숙소를 읽어 `isHidden` 빼고 거리 계산·정렬, 각각 `blogLinks` 최신 3개, 다른 places(숨김 제외) 중 직선거리 50km 이내 가까운 순 최대 3곳으로 `nearby`(없으면 `[]`), 숨김을 뺀 맛집·숙소로 `estimateCost`, 이 여행지의 추천 글(`isPublic && !isHiddenByAdmin`, 차단 회원 제외) 최신 20개 + 작성자 닉네임, 로그인 시 `visited` |
| `GET /api/records/me` | requireAuth | 내 records를 `visitedAt` 내림차순, 각 기록에 `place: { id, name, region, image }` |
| `POST /api/records` | requireAuth, writeLimiter, validate | 차단 사용자 403. `placeId`가 있으면 places에 있고 숨기지 않았는지 확인(없으면 404) 후 `placeName`·`region` 채움, 없으면 둘 다 필수. `userId = req.user.id`로 생성 → 201 |
| `PUT /api/records/:id` | requireAuth, validate | 앨범 없으면 404, `record.userId`가 내가 아니면 403 `FORBIDDEN`. `userId`·`isHiddenByAdmin`은 바꾸지 않고, 보낸 필드만 반영(`placeId`를 바꾸면 `placeName`·`region` 다시 채움) |
| `DELETE /api/records/:id` | requireAuth | 404/403 확인 후 삭제 → `{ id }`. (Cloudinary 사진 삭제는 하지 않음, 시간 남으면) |
| `POST /api/uploads/signature` | requireAuth | 아래 |
| `GET /api/records/public` | optionalAuth, validate | 추천 글(`isPublic && !isHiddenByAdmin`, **숨긴 여행지에 연결된 것·차단 회원 것 제외**) 최신순 20개씩 + 다음 쪽 여부(`hasMore`, 21개를 읽어 판단). 쿼리 `region`(없거나 코드, 틀리면 400)·`page`(기본 1, 1 이상 정수), 작성자 닉네임 |
| `GET /api/records/:id` | optionalAuth | 본인이면 Record, 남의 것은 추천 글일 때만 Review(관리자는 숨긴 공개 앨범도), 아니면 404(비공개를 403으로 알려 주지 않음). id가 ObjectId가 아니면 404 |
| `/api/admin/...` | requireAuth, requireAdmin, validate | `docs/api.md` 4절 그대로(함수·요청·응답). 여행지·맛집·숙소는 지우지 않고 `isHidden`. 새 manual id는 `manual-<지역>-<두 자리>`, 같은 지역 번호를 숫자로 읽어 최대 + 1(99 초과 400) |
| (공통) | | 추천·상세·인접 여행지에서 `isHidden: true` 제외, 숨긴 여행지 상세는 404, 상세의 `reviews`는 그 여행지의 추천 글, 맛집·숙소 `blogLinks`는 최신 3개. 앨범의 `placeId`가 있으면 `placeName`·`region`을 서버가 그 여행지 값으로 채움 |

업로드 서명:
```js
const timestamp = Math.round(Date.now() / 1000);
const params = { timestamp, folder: 'travel-guide/records', allowed_formats: 'jpg,png,webp' };
// 용량(5MB)은 서명으로 막지 못한다. 화면이 압축 후 5MB 넘으면 막고, 서버는 저장할 때 주소 형식만 검사한다
const signature = cloudinary.utils.api_sign_request(params, process.env.CLOUDINARY_API_SECRET);
// 응답: { cloudName, apiKey, timestamp, signature, folder: params.folder, allowedFormats: params.allowed_formats }
```
`CLOUDINARY_API_SECRET`은 응답에 절대 넣지 않는다.

찜·혼잡도(api.md v5, schema.md v8):
- `routes/wishes.js`: `GET /api/wishes`(최근 찜 순, 숨긴 여행지 제외), `PUT`·`DELETE /api/wishes/:placeId`(PUT은 여행지 확인 → 이미 찜이면 200 → 100개면 400 → `$addToSet`, DELETE는 `$pull`, 없어도 200). 모델 `User.wishPlaceIds`
- PlaceSummary·상세에 `wished`(`toPlaceSummary(place, { wished })`). 앨범을 만들거나 `placeId`로 연결하면 그 사용자 찜에서 `$pull`
- 상세 `crowd`: `upcomingCrowd(place.crowd)`(`utils/date.js`) = 오늘~오늘+6일만 날짜순 최대 7개(DB 스크립트가 채움, 없으면 `[]`)
- `app.js`에 `app.use('/api/wishes', wishesRoutes)`

## 8. 입력 검증 (`middleware/validate.js`)

서버가 마지막 방어선이다. 화면이 검사했더라도 다시 검사한다. 틀리면 `ApiError(400, 'VALIDATION_ERROR', '<무엇이 틀렸는지 한국어>')`.

아래 숫자의 원본은 `db/schema.md`(필드 규칙)와 `docs/api.md`(요청 검증)다. 두 문서의 "문서 버전"이 올라가면 이 표의 숫자가 원본과 같은지 먼저 확인하고, 다르면 원본을 따른다.

| 대상 | 규칙 |
| --- | --- |
| 모든 문자열 입력 | `typeof value === 'string'`인지 먼저 확인(객체·배열이면 거부) |
| email | 형식 확인(간단한 정규식), 100자 이하 |
| password | 8~64자 |
| nickname | 공백 제거 후 2~20자 |
| ageGroup, age | `isCode(AGE_GROUPS, v)` |
| purpose | `isCode(PURPOSES, v)` |
| companion | 없거나 `isCode(COMPANIONS, v)` |
| agreed | `=== true` |
| placeId | 키가 없거나 `null`이면 직접 입력(placeName 공백 제거 후 2~50자·region `isCode(REGIONS)` 필수), 문자열이면 1~50자이고 places에 있는 숨기지 않은 여행지 |
| title | 문자열, 50자 이하(없으면 `""`) |
| visitedAt | `/^\d{4}-\d{2}-\d{2}$/`, 실제 있는 날짜, `todayKst()`보다 늦으면 거부 |
| rating | 정수 1~5 |
| text | 문자열, 3,000자 이하(없으면 `""`) |
| images | 배열, 20개 이하, 각 항목 `url`이 `https://res.cloudinary.com/${CLOUDINARY_CLOUD_NAME}/image/upload/`로 시작, `publicId`가 `travel-guide/records/`로 시작 |
| restaurants, stays | 배열, 각각 5개·3개 이하, 각 항목 `name` 공백 제거 후 1~50자, `url`은 `null` 또는 `https://`로 시작하는 500자 이하 문자열 |
| isPublic | boolean |
| expenses (v8) | 배열 20개 이하, 각 항목 `category` `isCode(EXPENSE_CATEGORIES)`, `amount` 0~10,000,000 정수(`validateExpenses`) |
| blogLink(관리자) | targetType `isCode(LINK_TARGETS)`, url `https://`로 시작·500자 이하, title 1~100자 |
| q(여행지 검색) | 문자열, 공백 제거 후 1~30자 |
| page | 없으면 1, 1 이상 정수 |
| hidden(관리자 앨범 목록) | 없거나 `"true"` |
| 관리자 수정 | `isHidden`·`isHiddenByAdmin`·`isBlocked`는 boolean. 관리자 여행지·맛집·숙소 필드는 schema.md 그 컬렉션 규칙 그대로(이름·주소 필수, `lat`·`lng` 숫자, 태그 코드 1개 이상, `summary` 60자 이내, `priceMin <= priceMax`, 숙소 `type` 코드, `image`·`images`는 `https://` 주소, `images` 10개 이하), POST의 `region`은 `isCode(REGIONS)` |

## 9. 계산 함수 (`db/schema.md` "3. 계산 규칙"과 똑같이)

```js
// utils/score.js
export function scorePlace(place, { age, purpose, companion }) // → 숫자 (목적 3 + 연령대 2 + 동행 1, 만점 6)
export function recommend(places, { age, purpose, companion }, visitedIds = new Set(), includeVisited = false)
// → { items, similar }  각 원소는 { place, score }. items: 연령대·목적 둘 다 일치, similar: items < 3일 때 하나만 일치 최대 6곳
//   정렬: 점수 내림차순, 같으면 name 가나다순(localeCompare 'ko'). 가본 곳 제외 규칙 적용

// utils/distance.js
export function haversineKm(a, b) // a, b = { lat, lng } → 소수 첫째 자리 반올림 km

// utils/cost.js
export function estimateCost(place, restaurants, stays)
// → { perPerson: { min, max }, stay: { min, max } | null, missing, priceDate }  규칙은 schema.md(priceMin·priceMax 한쪽만 있으면 남은 값으로 대체). missing은 "fee" | "food" | "stay"의 배열
// 주의: 계산 함수·권한 검사·입력 검증 등 핵심 로직에는 한국어로 "왜"를 짧게 주석으로 남긴다.

// utils/date.js
export const todayKst = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(new Date()); // "YYYY-MM-DD"
export const fromDateString = (s) => new Date(`${s}T00:00:00.000Z`);
export const toDateString = (d) => d.toISOString().slice(0, 10);
```

## 10. 테스트 (`tests/`, Vitest)

최소한 아래를 확인한다(기대값의 원본은 `db/schema.md` "3. 계산 규칙". 규칙이 바뀌면 테스트 값도 같은 PR에서 고친다):
- `scorePlace`: 셋 다 일치 6점, 동행 없이 목적·연령대 일치 5점, 목적만 3점, 연령대만 2점, 아무것도 안 맞음 0점
- `recommend`: items가 2곳이면 similar가 채워짐, 3곳이면 similar `[]`, 가본 곳 제외·포함, 동점 이름순
- `haversineKm`: 서울시청(37.5663, 126.9779)–부산시청(35.1798, 129.0750) 약 325km(±5)
- `estimateCost`: 정상(`perPerson`·`stay` 모두 값), 숙소 가격 없음 → `stay: null`·`missing: ["stay"]`, 입장료 `null` → 0으로 계산·`missing`에 `"fee"`, 맛집 가격 없음 → 식사 0·`"food"`, 한쪽 가격만 있음(예: 맛집 `priceMin: 9000, priceMax: null` 하나) → `perPerson`의 `min`·`max` 모두 그 값으로 계산(`min <= max` 유지)
- 인접 여행지: 50km 넘는 곳은 빠지고, 50km 안이 없으면 `[]`
- `validate`: 별점 0·6·3.5 거부, `email: { "$gt": "" }` 거부, 미래 날짜 거부, 남의 Cloudinary 주소 거부
- 권한: 일반 사용자가 `/api/admin/...` → 403, 차단 사용자 로그인 → 403, 남의 앨범 수정 → 403, 남의 비공개 앨범 보기 → 404, 숨긴 여행지 상세 → 404
- 앨범: `placeId` 없이 placeName·region으로 저장됨, 사진 21장·맛집 6곳 거부, 가본 곳 제외는 `placeId` 있는 앨범만

## 11. 하지 않는 것

- `places`·`restaurants`·`stays`에 관리자 API 밖에서 쓰기 금지, 문서 삭제 금지(숨김만)
- `users.role` 바꾸기 금지(DB 스크립트 몫)
- 응답에 `passwordHash`, 이메일(내 정보 외), `userId`(후기), 비밀 값, 오류 stack 금지
- 사진 파일을 서버로 받지 않음(서버 메모리 1GB·대역폭 10Mbps·임시 디스크. 사진은 브라우저에서 Cloudinary로 바로)
- TourAPI 호출 금지(키는 `db/`에만 있음)
- `docs/api.md`에 없는 주소·필드를 만들지 않음. 필요하면 계약 변경 PR

## 12. 일정별 완료 기준 (월·화 코딩, 화 저녁 기능 마감)

| 날짜 | 완료 기준 |
| --- | --- |
| 11/30(월) 오전 | `npm run dev`로 `GET /api/health` → `{ data: { ok: true } }`, 빈 서버를 클라우드타입 `travel-api-dev`에 배포해 `/api/health` 응답 확인(Node 24 선택 가능 여부, 자동 배포 여부), Atlas 연결 확인(`backend/.env`는 준비됨) |
| 11/30(월) 저녁 | 모델 6개(BlogLink 포함), `utils/score.js`·distance·cost + 테스트, `GET /api/places/recommend`·`/search`·`/:id`, 로그인 3개 API → 기본 GET API(health·auth/me·추천·검색·상세·records/me) 로컬 동작 |
| 12/1(화) 오후 3시 | 앨범 API 4개(직접 입력 포함), 추천 글 API 2개, 업로드 서명, 가본 곳 제외, `requireAdmin`·차단. 진행 점검 |
| 12/1(화) 저녁 | 관리자 API(`docs/api.md` 4절), 숨김 제외 반영 → **기능 마감** |
| 12/2(수) | 클라우드타입 `travel-api`(시연용) 배포: 환경 변수 등록(`MONGODB_URI`는 `app_prod`·travel_prod), Vercel Production 주소를 `CLIENT_URL`에. 화면 담당에게 두 서버 주소 전달. 수동 확인 목록 함께 |
| 12/3(목) | 버그 수정, 보안 점검 체크리스트(기본계획서), `npm audit` |
| 12/4(금) | 남은 버그, 시연 서버 점검 |
| 12/5(토) | 최종 테스트, 리허설 |
