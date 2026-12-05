# frontend/AGENTS.md (프론트 담당 폴더)

> **작업 전에 읽을 파일 (모두 연 뒤에 코드를 쓴다)**
> 1. `../AGENTS.md`: 공통 규칙(담당 범위, 이름 규칙, 동시 작업·계약 변경 절차, 환경 변수)
> 2. `../docs/api.md`: API 주소, 요청·응답 형식, 오류 코드, 프론트 함수 이름 → `src/api/`, `src/mocks/`가 이 문서와 같아야 한다
> 3. `../db/schema.md`: "4. 코드 값"(→ `src/constants/codes.js` 원본), "3. 계산 규칙"(화면에 보여줄 값의 의미)
> 4. 이 파일
>
> 충돌하면 `docs/api.md` → `db/schema.md` → 이 파일 순서로 따른다. 이 폴더 밖의 파일은 고치지 않는다(읽기만).
>
> **작업 흐름:** 구현은 Opus 5.5(추론 강도 중간), 검증은 Gemini4 Neon Medium이 하고, 문제가 나오면 Opus 5.5가 고친 뒤 Gemini가 다시 검증한다(최상위 `AGENTS.md` 4절 "AI 작업 흐름", 백엔드 외 모든 PR에 적용).

## 1. 맡은 일

화면 10개(앨범·추천 글·관리자 포함), 라우팅, 디자인(Tailwind v4), 서버 호출, 사진 압축·업로드, 화면 배포(Vercel, Root Directory `frontend`).
프론트 담당(DB 담당·팀장 겸임)만 고친다.

## 1-1. 발급·가입 (11/30 월 오전, 프론트 담당)

| 서비스 | 받는 것 | 넣는 곳 |
| --- | --- | --- |
| Figma | 팀 파일 1개 만들고 팀원 초대 | 없음 |
| 카카오 Developers (선택, 지도 표시할 때만) | 앱 등록 → JavaScript 키. 플랫폼 → Web에 `http://localhost:5173`과 Vercel 화면 주소 등록 | `frontend/.env`의 `VITE_KAKAO_MAP_KEY` + Vercel 화면 프로젝트 환경 변수 |

- 이 폴더에는 **비밀 키를 두지 않는다**. Cloudinary·TourAPI·DB 키는 받지도, 넣지도 않는다(사진 업로드 서명은 서버가 준다).
- Vercel 화면 프로젝트 이름은 `team-project`(저장소는 `team_project`지만 웹 주소에 밑줄을 쓸 수 없음). 이 이름이 미리보기 주소와 서버의 `CLIENT_URL_PATTERN`에 들어간다.
- Vercel 화면 프로젝트의 환경 변수: `VITE_API_URL`은 **Production = 클라우드타입 시연 서버(`travel-api`) 주소, Preview = 클라우드타입 개발 서버(`travel-api-dev`) 주소**, `VITE_USE_MOCK=false`, (선택) `VITE_KAKAO_MAP_KEY`. `VITE_` 값은 빌드할 때 들어가므로 바꾼 뒤에는 다시 배포한다.
- 네이버 지도·카카오맵 검색 링크는 키 없이 주소만 만든다.

## 2. 사용 패키지 (이 외에 추가하면 PR에 이유를 적는다)

버전은 최상위 `AGENTS.md` "기술 스택 버전" 표가 원본이다. `package.json`에 정확한 버전으로 적는다.

| 패키지 | 버전 |
| --- | --- |
| `react`, `react-dom` | 19.3.1 |
| `react-router` | 7.18.7 (**`react-router-dom` 아님**. `import { BrowserRouter, Routes, Route, Link, useNavigate, useSearchParams } from 'react-router'`) |
| `vite` | 8.4.0 |
| `@vitejs/plugin-react` | 6.3.0 |
| `tailwindcss`, `@tailwindcss/vite` | 4.3.5 |

`package.json`에 `"engines": { "node": "24.x" }`. 같은 폴더에 `.npmrc`(`save-exact=true`, `engine-strict=true`). 패키지를 설치하거나 바꾼 뒤에는 최상위에서 `npm run check:versions`.
사진 압축은 패키지 없이 브라우저 `canvas`로 한다. 서버 호출은 `fetch`만 쓴다(axios 쓰지 않음).

`package.json` scripts: `dev`(vite), `build`(vite build), `preview`. 린트는 최상위에서 `npm run lint`(이 폴더에 ESLint를 설치하지 않음)

## 3. 폴더와 파일 (이 이름 그대로 만든다)

```text
frontend/
├── package.json
├── .env.example          VITE_API_URL=http://localhost:4000 / VITE_USE_MOCK=true
├── vercel.json           { "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }  ← 새로고침 시 404 방지
├── index.html            탭 아이콘·theme-color·description
├── public/
│   ├── favicon.svg       사이트 아이콘(파랑 바탕 + 양갈래 리본 여자아이, 12/3 로고. 그림은 components/Logo.jsx의 Girl과 같음)
│   ├── apple-touch-icon.png  폰 홈 화면 아이콘 180px
│   ├── manifest.webmanifest  PWA(홈 화면에 추가하면 앱처럼 전체 화면으로 열림). 서비스 워커는 두지 않음(화면이 늘 최신이도록)
│   ├── icon-192.png, icon-512.png, icon-maskable-512.png  PWA 아이콘(favicon.svg에서 만듦. maskable은 둥근 모서리 없이 그림을 가운데 80%로)
│   └── placeholder.svg   사진이 없을 때 기본 이미지
├── vite.config.js        plugins: [react(), tailwindcss()]
└── src/
    ├── main.jsx          <BrowserRouter><AuthProvider><App/></AuthProvider></BrowserRouter>
    ├── App.jsx           라우트 정의 (4절)
    ├── index.css         @import "tailwindcss"; + @theme (8절)
    ├── constants/
    │   └── codes.js      db/schema.md "codes.js 원본"을 그대로 복사 (직접 수정 금지)
    ├── api/
    │   ├── client.js     공통 요청 함수 (5절)
    │   ├── auth.js       signup, login, getMe
    │   ├── places.js     getRecommendations, searchPlaces, getPlace
    │   ├── records.js    getMyRecords, getStories, getRecord, createRecord, updateRecord, deleteRecord, getUploadSignature, uploadImage
    │   └── admin.js      docs/api.md 4절 "프론트 함수" 열 그대로(getAdminPlaces 등)
    ├── mocks/            가짜 응답. docs/api.md 예시와 필드 이름까지 같게
    │   ├── auth.js
    │   ├── places.js
    │   ├── records.js
    │   └── admin.js
    ├── hooks/
    │   ├── useAuth.js    AuthProvider + useAuth (6절)
    │   ├── useApi.js     불러오기 → 로딩·오류·결과, reload
    │   └── useTitle.js   탭 제목 "화면 이름 · 발자국" (화면마다 첫 줄 근처에서 호출)
    ├── utils/
    │   ├── image.js      compressImage, thumbUrl (7절)
    │   ├── links.js      telUrl, naverMapUrl, kakaoMapUrl, naverBlogUrl (7절)
    │   ├── format.js     formatWon, formatDate
    │   └── album.js      diaryDate, fillItems(앨범 "일기 채우기" 6항목. 앨범 화면 카드와 마이페이지 "일기 N/6"이 같이 씀)
    ├── components/
    │   ├── Layout.jsx        헤더(로고, 메뉴: 추천 글 · 관리자(관리자만) · 마이페이지(로그아웃 상태면 로그인) · 앨범 만들기 · 로그아웃(이 둘은 로그인했을 때만), PC에서만 "모바일로 보기" 버튼) + <Outlet/> + 하단 출처 "자료 출처: 한국관광공사"
    │   ├── Loading.jsx       로딩 표시
    │   ├── ErrorMessage.jsx  props: message, onRetry
    │   ├── RequireAuth.jsx   로그인 안 했으면 /login?redirect=<현재 경로>로 보냄
    │   ├── PlaceCard.jsx     props: place(PlaceSummary)
    │   ├── TagList.jsx       props: ages, purposes, companions → 한글 표시
    │   ├── RestaurantList.jsx props: restaurants
    │   ├── StayList.jsx      props: stays
    │   ├── CostSummary.jsx   props: cost
    │   ├── ReviewList.jsx    props: reviews(추천 글 카드 목록)
    │   ├── PlaceLinkList.jsx props: items(`{ name, url }[]`) 앨범의 주변 맛집·숙소
    │   ├── Logo.jsx          헤더 로고(폴짝 뛰는 여자아이 + 사람 발자국 + "발자국", 글자는 Jua). PawIcon(발바닥 하나, 발자국 지도·배지용)도 내보냄
    │   ├── MapModal.jsx      상세 "지도에서 보기"·추천 결과 "지도로 보기": 여행지·맛집·숙소 위치를 화면 안 팝업 지도에(크기 조절 resize, 끌어서 이동, 버튼·마우스 휠 확대·축소, Esc 닫기). marker에 href가 있으면(추천 결과) 핀을 눌러 그 여행지 상세로. OpenStreetMap 타일을 직접 깔고 출처 표시(키·패키지 없음)
    │   ├── CourseSection.jsx 상세의 "1박 2일 추천 코스"(점심·여행지·저녁·숙소 / 아침·함께 가볼 곳, 인원수별 총액). 상세 API 데이터로 화면에서 계산(API 추가 없음)
    │   ├── FootprintMap.jsx  마이페이지 "내 발자국 지도"(16개 시·도 칸 지도, 다녀온 곳에 도장, 도장 칸을 누르면 그 지역 앨범 팝업) + FootprintBadges(발자국 배지 6개). 내 앨범의 region으로 화면에서 계산(API 추가 없음)
    │   └── PhotoUploader.jsx props: value(images[]), onChange(images[]), onBusyChange(boolean, 올리는 중 여부)
    └── pages/
        ├── HomePage.jsx      대표 사진 7장 슬라이드(화면 폭 배경, 5초마다 자동·밀어서·점 눌러 넘김, 움직임 줄이기 설정이면 자동 안 함. 공공누리 제1유형만. 제목·소개 글은 고정, 오른쪽 아래 출처는 사진마다 바뀜) → 그 아래 조건 고르기 카드(ConditionForm, 사진을 가리지 않음) → 목적 5개 → 지역 16개(지역별 추천 글) → 사진 찍기 좋은 여행지 4곳(로그인하면 내 연령대·가본 곳 제외) → 이렇게 추천해요 → 추천 글 4개 → 앨범 만들기 안내
        ├── ConditionPage.jsx
        ├── ResultPage.jsx
        ├── PlaceDetailPage.jsx
        ├── RecordFormPage.jsx
        ├── LoginPage.jsx
        ├── MyPage.jsx        PC는 두 칸(왼쪽: 프로필·발자국 지도·"가고 싶은 곳"은 처음부터 펼침, "발자국 배지"는 눌러야 펼침(한 번에 하나), 오른쪽: 내 앨범 = 지역 칩 + 연도 탭, 칸 안 스크롤 없이 아래로 이어서 표시). 표지 카드에 별점 도장·공개 여부·"일기 N/6", 누르면 앨범 팝업(RecordDetailPage를 recordId로). 수정·공개·삭제는 앨범 안에서
        ├── StoryListPage.jsx 추천 글 코너(공개 앨범 목록)
        ├── RecordDetailPage.jsx 앨범·추천 글 보기(매거진 모양: 맨 위 표지는 여행지 대표 사진(자르지 않음, 없으면 내 첫 사진)에 제목·별점, 이야기, 사진 격자(크게 보기 팝업), 먹은 곳·잔 곳 카드. 본인이면 수정·삭제·공개 전환과 빈 항목 "일기 채우기" 카드)
        ├── MobilePreviewPage.jsx PC에서 폰 크기 틀로 보기(`/mobile?path=`)
        └── AdminPage.jsx     관리자 화면(탭: 여행지·맛집·숙소 / 블로그 글 연결 / 추천 글(숨기기, 직접 입력 앨범을 여행지에 연결, 작성자 차단) / 회원 / 발자국 배지 발급 기준 보기)
```

## 4. 라우트 (주소와 쿼리 이름 고정)

| 주소 | 페이지 | 로그인 | 비고 |
| --- | --- | --- | --- |
| `/` | HomePage | - | 홈 안의 조건 고르기 카드에서 바로 `/results?age=&purpose=&companion=`으로. 목적 카드는 `/conditions?purpose=<코드>`, 지역 버튼은 `/stories?region=<코드>` |
| `/conditions` | ConditionPage | - | 연령대·목적 필수, 동행 선택. 로그인했으면 `user.ageGroup`을 연령대 기본값으로 미리 선택. 제출 → `/results?age=20s&purpose=photo&companion=couple` |
| `/results` | ResultPage | - | 쿼리 `age`, `purpose`, `companion`, `includeVisited`를 그대로 `getRecommendations`에 넘김. 필수 값이 없으면 API를 호출하지 않고 `/conditions`로 |
| `/places/:id` | PlaceDetailPage | - | `getPlace(id)` |
| `/places/:id/record` | RecordFormPage (새 기록) | 필요 | 저장 후 `/places/:id` |
| `/records/:recordId/edit` | RecordFormPage (수정) | 필요 | `getMyRecords()`에서 해당 기록을 찾아 채움 |
| `/login` | LoginPage | - | 쿼리 `redirect`(기본 `/`). 로그인·가입 탭 |
| `/mypage` | MyPage | 필요 | `getMyRecords()`. "앨범 만들기" → `/records/new` |
| `/records/new` | RecordFormPage (새 앨범) | 필요 | 여행지 이름을 입력하면 `searchPlaces({ q, region })`로 우리 여행지를 골라 `placeId`를 넣고, "목록에 없어요"를 누르면 `placeName`·`region` 직접 입력(`placeId: null`) |
| `/stories` | StoryListPage | - | 쿼리 `region`, `page` → `getStories` |
| `/records/:id` | RecordDetailPage | - | `getRecord(id)`. 본인 것이면 수정·삭제·공개 전환 버튼 |
| `/admin` | AdminPage | 관리자 | `user.role !== 'admin'`이면 홈으로. 헤더의 "관리자" 메뉴도 관리자에게만 보임 |
| `/mobile` | MobilePreviewPage | - | PC에서 폰 크기(390×844) 틀 안에 사이트를 iframe으로 띄워 눌러 봄. 쿼리 `path`(우리 사이트 안 주소만, 기본 `/`). 헤더 "모바일로 보기" 버튼(PC에서만 보임)이 지금 화면 주소를 `path`로 넘김 |
| `*` | 없는 주소 | - | "페이지를 찾을 수 없습니다" + 홈 링크 |

모든 페이지는 `Layout` 안에 둔다. 쿼리 이름은 API와 같은 `age`, `purpose`, `companion`을 쓴다(`with` 금지).

## 5. 서버 호출 규칙 (`src/api/`)

- 페이지와 컴포넌트는 `fetch`를 직접 부르지 않는다. 반드시 `src/api/*.js`의 함수만 쓴다.
- 함수 이름과 인자는 `docs/api.md` "3. API 목록"의 "프론트 함수" 열과 같다.
- 모든 함수는 응답의 `data` 안쪽만 돌려준다. 예: `getPlace(id)` → `{ place, restaurants, stays, nearby, cost, reviews, visited }`

`client.js`가 할 일:

```js
// 사용 예: request('/api/places/recommend', { query: { age, purpose, companion } })
//         request('/api/records', { method: 'POST', body, auth: true })
export class ApiError extends Error { /* status, code, message */ }
export async function request(path, { method = 'GET', query, body, auth = false } = {}) { /* ... */ }
```

1. 주소: `import.meta.env.VITE_API_URL + path` (+ `query`에서 값이 `undefined`·`''`인 항목은 뺌)
2. 토큰: `localStorage`의 `travelGuide.token`이 있으면 **항상** `Authorization: Bearer` 헤더를 붙인다(로그인 "선택" API에서도 가본 곳이 반영되도록). `auth: true`인데 토큰이 없으면 요청하지 않고 `ApiError(401, 'UNAUTHORIZED')`
3. 응답이 `{ error }`면 `ApiError(status, error.code, error.message)`를 던진다. 네트워크 오류는 `ApiError(0, 'NETWORK_ERROR', '서버에 연결할 수 없습니다')`
4. `UNAUTHORIZED`를 받으면 토큰을 지우고 `window.dispatchEvent(new Event('auth:logout'))`
5. `localStorage`의 토큰을 읽고 쓰는 곳은 `client.js`와 `useAuth.js` 두 곳뿐이다.

새 API 파일 `admin.js`도 같은 규칙을 따르고, `src/mocks/`에 같은 이름의 가짜 응답을 둔다. 관리자 메뉴·화면은 `user.role === "admin"`일 때만 보이지만, 실제 권한 검사는 서버가 한다(`db/schema.md` 2-1절).

가짜 응답 전환: 각 api 함수 첫 줄에서 `if (import.meta.env.VITE_USE_MOCK === 'true') return mock.getPlace(id);` 처럼 `src/mocks/`의 같은 이름 함수를 부른다. 가짜 응답도 `data` 안쪽 모양으로 돌려준다.

## 6. 로그인 상태 (`src/hooks/useAuth.js`, 11/30 월 저녁까지 완성)

```js
// const { user, isLoggedIn, loading, login, signup, logout } = useAuth();
// login(email, password), signup({ email, password, nickname, ageGroup, agreed }) → 성공 시 user, 실패 시 ApiError를 던짐
// 앱 시작 시 토큰이 있으면 getMe()로 user를 채운다. 'auth:logout' 이벤트를 받으면 user를 비운다.
```

- 토큰 저장 키: `travelGuide.token` (다른 이름 금지)
- 로그인 성공 후 `redirect` 쿼리 주소로 이동한다. 이메일은 앞뒤 공백을 제거(`trim()`)한 뒤 검증·전송한다.
- 상세 화면의 "다녀왔어요": 로그인했으면 `/places/:id/record`, 아니면 `/login?redirect=/places/:id/record`

## 7. 사진, 링크, 표시 규칙

**사진 업로드 (`PhotoUploader` + `utils/image.js` + `api/records.js`)**
1. `<input type="file" accept="image/jpeg,image/png,image/webp" multiple>`. 이미 올린 것과 합쳐 20장이 넘으면 막는다(장수의 원본은 `db/schema.md` records.images).
2. `compressImage(file)`: canvas에 다시 그려 긴 변 최대 1600px, `image/webp` 품질 0.8로 만든다. 이렇게 하면 위치 정보(GPS)도 지워진다. 결과가 5MB를 넘으면 "사진이 너무 큽니다"로 막는다.
3. 사진마다 `getUploadSignature()`를 새로 받고 `uploadImage(blob, signature)`로 Cloudinary에 직접 올린다. form-data 항목은 `file`, `api_key`, `timestamp`, `signature`, `folder`, `allowed_formats` (값은 서명 응답 그대로)
4. Cloudinary 응답의 `secure_url` → `url`, `public_id` → `publicId`로 바꿔 `{ url, publicId }`를 기록에 넣는다.
5. 사진 파일을 우리 서버(`/api/records`)로 보내지 않는다.
6. 올리는 동안 `onBusyChange(true)`로 알리고, 앨범 폼은 그동안 저장 버튼을 잠근다(올리는 중에 저장하면 그 사진이 앨범에서 빠진다).

**썸네일 `thumbUrl(url, width = 400)`**: 회원이 올린 사진(Cloudinary `/image/upload/` + `/travel-guide/records/`)이면 `/image/upload/` 뒤에 `w_<width>,c_fill,q_auto,f_auto/`를 넣는다. 그 밖(TourAPI 사진. `db/schema.md` v7부터 Cloudinary `travel-guide/tourapi/`에 복사돼 있어도)은 그대로 돌려준다(저작권 제3유형은 변경 금지). `null`이면 기본 이미지를 보여준다.

**지도 링크 (`utils/links.js`)**: 이름 앞에 지역 한글명을 붙여 검색한다.
- `telUrl(tel)` → `tel:` + 숫자와 하이픈만 남긴 번호. `tel`이 `null`이면 전화 버튼을 숨긴다
- `naverMapUrl(name, region)` → `https://map.naver.com/p/search/` + `encodeURIComponent(REGIONS[region] + ' ' + name)`
- `kakaoMapUrl(name, region)` → `https://map.kakao.com/?q=` + 같은 검색어
- `naverBlogUrl(name, region)` → `https://search.naver.com/search.naver?where=blog&query=` + 같은 검색어. 맛집·숙소마다 "블로그 후기 검색" 버튼. 블로그 글·사진을 우리 화면에 가져와 보여주지 않는다(링크만)
- 새 탭으로 열고 `rel="noopener noreferrer"`를 붙인다. 단 **지도 링크**(네이버 지도·카카오맵·예약·길찾기)와 맛집·숙소의 **블로그 후기 링크**("블로그 후기 검색", 관리자가 연결한 `blogLinks`)는 `mapPopup`(`openPopup`)으로 크기를 조절할 수 있는 팝업 창(처음 960×760, 화면 가운데)에 연다. 네이버 지도는 다른 사이트 안에 넣는 것을 막아 두어(`X-Frame-Options: DENY`) 화면 안 모달로는 열 수 없다. Ctrl·Shift·가운데 클릭이나 팝업 차단이면 원래대로 새 탭

**표시**
- 코드 값은 `constants/codes.js`로 한글로 바꿔 보여준다. 화면에 영문 코드가 보이면 버그다.
- 금액: `formatWon(n)` → `"12,000원"`, `null`이면 `"정보 없음"`
- 예상 비용은 두 줄로 나눠 보여준다: `"1인 약 2.7만~3.9만 원 (입장료 + 식사 3끼)"`, `"숙소 1박 8만~15만 원 (객실 요금)"`, 그 아래 `"교통비 제외 · 2026-12-01 기준"`. `cost.stay`가 `null`이면 숙소 줄 대신 "숙소 가격 정보 없음". `cost.missing`에 `fee`·`food`가 있으면 "입장료(또는 식사) 가격 정보가 없어 제외" 안내를 붙인다.
- 맛집·숙소 목록: `image`가 있으면 작은 사진(없으면 기본 이미지), `tel`이 있으면 전화 버튼(`telUrl`), "블로그 후기 검색" 버튼(`naverBlogUrl`), 관리자가 연결한 `blogLinks`(제목 링크, 최대 3개). 사진이 2장 이상이면 "사진 N장" 버튼으로 화면 안 사진 팝업(`<dialog>`, Esc·바깥 클릭으로 닫힘)을 연다.
- 앨범의 주변 맛집·숙소(`PlaceLinkList`): 이름을 보여주고 `url`이 있으면 링크, 없으면 `naverBlogUrl(name, region)`으로 검색 링크. 앨범 폼에서는 "이름(필수) + 블로그·지도 주소(`url`, 선택, `https://`로 시작)" 입력 줄을 맛집 5개·숙소 3개까지 추가·삭제(도로명 주소 칸은 없음)
- 앨범 폼: 우리 여행지에서 왔으면(`/places/:id/record`) 여행지를 고정해 보여주고, `/records/new`면 여행지 검색 또는 "목록에 없어요 → 이름·지역 직접 입력". 공개 여부 옆에 "공개하면 추천 글로 모두에게 보입니다" 안내
- 여행지 상세·맛집·숙소 사진: `[image, ...images]`(null 제외)를 넘겨 보는 사진 목록으로 보여준다. TourAPI 사진은 자르거나 바꾸지 않는다(저작권 제3유형은 변경 금지).
- 앨범 이야기·추천 글은 `{text}`로만 출력한다.
- 인접 여행지: `nearby`가 `[]`이면 섹션을 통째로 숨긴다.
- 후기 글은 `{text}`로만 출력한다. `dangerouslySetInnerHTML` 금지.
- 날짜: `visitedAt`은 이미 `"YYYY-MM-DD"`이므로 그대로 보여주거나 `formatDate`로 `"2026.11.20"`.

## 8. 디자인 규칙 (Tailwind v4)

- `tailwind.config.js`를 만들지 않는다. 색·글꼴은 `src/index.css`의 `@theme`에만 둔다.

```css
@import "tailwindcss";
@theme {
  --color-primary: #2563eb;   /* 11/30 월 디자인 기준으로 바꿈 */
  --color-accent: #f59e0b;
  --color-secondary: #8b5cf6; /* 추천 버튼 그라디언트 끝 색 */
  --font-sans: "Pretendard", system-ui, sans-serif;
  --font-logo: "Jua", "Pretendard", sans-serif; /* 헤더 로고 글자만(Logo.jsx). index.html에서 세 글자만 받음 */
}
```

- 컴포넌트에서 색은 `bg-primary`, `text-accent`처럼 테마 이름으로만 쓴다. `bg-[#123456]` 같은 임의 색 금지.
- `public/favicon.svg`, `public/apple-touch-icon.png`, `public/icon-*.png`, `public/manifest.webmanifest`(`theme_color`), `index.html`의 `theme-color`는 CSS 변수를 쓸 수 없어 색을 직접 적었다. `@theme` 색을 바꾸면 이곳들도 함께 바꾼다(PNG는 SVG에서 다시 만든다).
- 모바일(360px) 먼저 만들고 `md:`로 PC를 맞춘다.
- 사진에는 `alt`(여행지·맛집 이름), 버튼은 최소 높이 44px, 아이콘만 있는 버튼에는 `aria-label`.
- 서버(클라우드타입 무료)는 하루 한 번 멈추거나 잠깐 응답이 없을 수 있다. 네트워크 오류(`NETWORK_ERROR`)는 "서버에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요" + 다시 시도 버튼으로 보여준다.
- 모든 데이터 화면은 세 상태를 처리한다: 로딩(`Loading`), 오류(`ErrorMessage` + 다시 시도), 빈 결과("조건에 맞는 여행지가 없습니다").

## 9. 하지 않는 것

- TourAPI·Cloudinary 관리 API를 직접 부르지 않는다(Cloudinary 업로드만 예외).
- 비밀 값을 `.env`나 코드에 넣지 않는다. 이 폴더의 환경 변수는 `VITE_API_URL`, `VITE_USE_MOCK` 두 개뿐이다. 지도 표시(선택)를 할 때만 `VITE_KAKAO_MAP_KEY`를 추가한다(도메인이 제한된 공개용 키).
- `docs/api.md`에 없는 필드를 읽거나 보내지 않는다. 필요하면 `// TODO(계약):`을 남기고 멈춘다.
- `backend/`, `db/`의 파일을 고치지 않는다.

## 10. 일정별 완료 기준 (월·화 코딩, 화 저녁 기능 마감)

| 날짜 | 완료 기준 |
| --- | --- |
| 11/30(월) 오전 | `npm run dev` 동작, 디자인 기준(색 2~3개·글꼴·화면 폭) → Tailwind 테마, 라우트 뼈대, `codes.js` 복사(있음), mocks 파일(auth·places·records) |
| 11/30(월) 저녁 | Layout, Home, Conditions, Results, PlaceDetail(맛집·숙소·인접·비용·추천 글 자리)이 가짜 응답으로 동작, `useAuth.js` 완성 |
| 12/1(화) 오후 3시 | `VITE_USE_MOCK=false`로 실제 서버 연결, 앨범 폼(사진 20장·주변 맛집·숙소·직접 입력), 상세의 사진 목록·블로그 링크, 추천 글 코너 2개 화면. 진행 점검 |
| 12/1(화) 저녁 | AdminPage, 모바일 확인 → **기능 마감** |
| 12/2(수) | Vercel 배포(`VITE_API_URL`=클라우드타입 시연 서버 주소), 수동 확인 목록 함께 |
| 12/3(목)~12/4(금) | 버그 수정, 디자인 다듬기 |
| 12/5(토) | 최종 테스트, 리허설 |
