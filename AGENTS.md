# AGENTS.md (저장소 공통 규칙)

이 파일은 이 저장소에서 일하는 모든 사람과 AI 코딩 도구가 **가장 먼저 읽는** 공통 규칙이다.
폴더별 세부 규칙은 `frontend/AGENTS.md`, `backend/AGENTS.md`, `db/AGENTS.md`에 있다.

## 1. 프로젝트 한 줄 요약

연령대·여행 목적·동행을 고르면 전국 여행지와 근처 맛집·숙소(블로그 연결)·예상 비용을 추천하는 여행지 소개 사이트. 회원은 다녀온 곳을 여행 앨범(이야기·사진·주변 맛집·숙소)으로 남기고, 공개하면 추천 글이 된다(가본 곳은 다음 추천에서 뺌). 관리자가 전체를 관리한다. 팀원 2명(프론트·DB·팀장 김경민 `nounsoft`, 백엔드 김찬주 `ckswn0125`), 7일.

## 2. 문서 우선순위 (충돌하면 위가 이긴다)

1. `docs/api.md`: API 주소, 요청·응답 형식, 오류 코드 (프론트·백엔드 공통 약속)
2. `db/schema.md`: 컬렉션·필드 이름·타입, 코드 값, 계산 규칙 (백엔드·DB 공통 약속)
3. 폴더별 `AGENTS.md`
4. 기본계획서 (`docs/기본계획서.md`). **GitHub의 MD 파일이 원본**이고, 온라인 문서(Claude Docs)는 읽기·댓글용 사본이라 최신이 아닐 수 있다

**AI 도구 규칙:** 1·2번 문서에 없는 필드, 주소, 코드 값을 지어내지 않는다. 필요하면 코드를 쓰지 말고 `// TODO(계약): <필요한 것>`을 남긴 뒤 사람에게 "docs/api.md(또는 db/schema.md)에 이 항목 추가가 필요하다"고 알리고 멈춘다.

### 문서 지도 (어떤 파일이 무엇이고, 누가 읽나)

| 파일 | 내용 | 반드시 읽는 사람 |
| --- | --- | --- |
| `AGENTS.md` (이 파일) | 공통 규칙 | 모두 |
| `frontend/AGENTS.md` | 프론트 작업 규칙 | 프론트 |
| `backend/AGENTS.md` | 백엔드 작업 규칙 | 백엔드 |
| `db/AGENTS.md` | DB·데이터 작업 규칙 | DB |
| `docs/api.md` | API 계약 | 프론트, 백엔드 |
| `db/schema.md` | 스키마·코드 값·계산 규칙 계약 | 백엔드, DB, 프론트(코드 값·계산 결과 표시) |
| 기본계획서 | 일정·범위·역할의 배경 | 모두(처음 한 번), 일정 확인 시 |
| `CLAUDE.md` (최상위·폴더별) | Claude Code용. 위 파일들을 자동으로 불러오는 한 줄짜리 연결 파일 | 직접 읽을 필요 없음 |
| `.github/copilot-instructions.md` | GitHub Copilot용 연결 파일 | 직접 읽을 필요 없음 |
| `.github/pull_request_template.md` | PR을 열면 자동으로 뜨는 확인 목록 | PR 올리는 사람 |
| `.github/workflows/checks.yml` | GitHub Actions 자동 검사(PR·`main` push마다): lint, Prettier, `check:versions`, 그리고 파일이 생기면 `check:codes`·백엔드 테스트·화면 빌드 | 직접 읽을 필요 없음. 실패하면 PR의 "Details"에서 원인 확인 |
| `README.md` | 저장소 첫 화면: 소개, 처음 한 번 할 일, 문서 안내, 작업 요약, 주소 | 모두(처음 한 번) |
| `.nvmrc`, `.gitattributes`, 폴더별 `.npmrc` | Node 버전, 줄바꿈(LF), 정확한 버전 설치 고정 | 직접 읽을 필요 없음 |
| `scripts/check-codes.mjs` | `npm run check:codes`: `codes.js` 세 복사본 검사 | 계약 변경 PR 올리는 사람 |
| `scripts/check-versions.mjs` | `npm run check:versions`: 폴더별 `package.json`·lock 파일이 버전표와 같은지 검사 | 패키지를 추가·변경한 PR 올리는 사람 |

**AI 도구별로 자동으로 읽는 것**

| 도구 | 자동으로 읽는 파일 | 사람이 해 줄 일 |
| --- | --- | --- |
| Claude Code | 최상위 `CLAUDE.md` → `AGENTS.md`. 폴더 안에서 작업하면 그 폴더 `CLAUDE.md` → 폴더 `AGENTS.md` + 필요한 계약 문서까지 | 없음 |
| Codex, Cursor 등 `AGENTS.md`를 지원하는 도구 | 최상위와 작업 폴더의 `AGENTS.md` | 각 `AGENTS.md` 맨 위 "작업 전에 읽을 파일"을 AI가 열어 읽었는지 확인 |
| GitHub Copilot | `.github/copilot-instructions.md` | 채팅에서 작업 폴더의 `AGENTS.md`와 계약 문서를 첨부(#file) |
| Gemini4 Neon Medium (백엔드 외 PR 검증 담당, 4절 "AI 작업 흐름") | 없음 | Claude Code가 `agy`로 계획 모드(수정 불가)로 부른다. 질문에 작업 폴더의 `AGENTS.md`, `docs/api.md`, `db/schema.md`, 최상위 `AGENTS.md` 2·3·4·7·8절과 `git diff main...<브랜치>` 결과를 넣고 "고치지 말고 문제 목록만"이라고 지시 |
| 그 밖의 AI(웹 채팅 등) | 없음 | 작업 폴더의 `AGENTS.md`, `docs/api.md`, `db/schema.md`를 직접 붙여 넣고 "이 규칙대로"라고 지시 |

**AI 도구가 작업을 시작할 때 할 일:** 작업 폴더의 `AGENTS.md` 맨 위 "작업 전에 읽을 파일"을 모두 연다. 하나라도 열 수 없으면 코드를 쓰지 말고 사람에게 알린다.

## 3. 폴더와 담당 (자기 폴더만 고친다)

| 경로 | 담당 | 다른 사람이 고칠 때 |
| --- | --- | --- |
| `frontend/` | 프론트 담당 | 고치지 않는다. 필요하면 이슈나 채팅으로 요청 |
| `backend/` | 백엔드 담당 | 고치지 않는다. 필요하면 이슈나 채팅으로 요청 |
| `db/` (단, `db/schema.md` 제외) | DB 담당 | 고치지 않는다 |
| `docs/api.md` | 백엔드 담당이 쓰고, 프론트 담당이 승인 | "계약 변경" PR로만 고친다 (5절) |
| `db/schema.md` | DB 담당이 쓰고, 백엔드 담당이 승인 | "계약 변경" PR로만 고친다 (5절) |
| 최상위 파일(`AGENTS.md`, `CLAUDE.md`, `README.md`, `.gitignore`, `package.json`, `eslint.config.js`, `.prettierrc`, `.prettierignore`), `.github/`, `scripts/`, `docs/기본계획서.md` | 팀장 | 팀장에게 요청 |

AI 도구는 작업 중인 폴더 밖의 파일을 만들거나 고치지 않는다. 다른 폴더의 파일은 **읽기만** 한다.

## 4. 동시 작업 규칙 (충돌 최소화)

### 브랜치와 PR

- `main`에 직접 푸시 금지. 브랜치 이름은 `<종류>/<폴더>-<내용>`: `feat/fe-result-page`, `feat/be-recommend-api`, `feat/db-fetch-script`, `fix/be-login-error`, `contract/api-add-field`
- 한 PR에는 **한 폴더**만 담는다. 예외는 "계약 변경" PR과, 규칙 문서끼리 내용을 맞추는 문서 PR(최상위·폴더별 `AGENTS.md`, `docs/기본계획서.md`, `.github/` 템플릿만 고치고 코드는 건드리지 않는 것)뿐이다.
- PR은 작게, 하루 1개 이상 올린다. 300줄을 넘으면 나눈다.
- 아침에 작업 시작 전 `git pull origin main`, PR 올리기 직전에 한 번 더 `main`을 합친다.
- PR 승인: **백엔드 PR(`backend/`만 고친 것)은 김경민 또는 김찬주**가 승인한다(김찬주는 자동 검사가 통과하면 자기 PR을 직접 합칠 수 있다). **그 밖의 PR(프론트·DB·문서·최상위·계약 변경)은 김경민**이 승인하고 합친다(김경민 자신의 PR은 저장소 관리자 예외로 승인 없이 합친다). 누구도 `main`에 직접 푸시할 수 없고, 자동 검사는 모두 통과해야 한다. 승인자는 `.github/CODEOWNERS`가 정한다. 합친 사람이 브랜치를 지운다.
- 커밋 메시지: `feat: 추천 결과 화면 추가`, `fix: 로그인 오류 문구 수정`, `docs: api 명세에 companion 추가` (종류는 영어, 내용은 한국어)

### AI 작업 흐름 (백엔드 외 모든 PR, 11/29 결정)

**대상:** `backend/`만 고친 PR을 뺀 모든 PR(프론트·DB·문서·최상위 설정·계약 변경). 이 문서에서 "(백엔드 외)"라고 쓰면 이 범위다. `backend/`는 김찬주가 정한 방식을 따른다.

| 단계 | 누가 | 하는 일 | 결과물 |
| --- | --- | --- | --- |
| 1. 구현 | Claude Code · **Opus 5.5**(추론 강도 중간) | 작업 브랜치에서 코드·문서를 쓰고, 8절 검사(lint·Prettier·빌드·테스트, 해당하면 `check:codes`·`check:versions`)를 통과시킨 뒤 브랜치에 커밋 | 브랜치 커밋 |
| 2. 검증 | **Gemini4 Neon Medium** | `main`과 브랜치의 차이(`git diff main...<브랜치>`)를 아래 기준으로 검토한다. **어느 브랜치에서도 파일을 고치거나 커밋·푸시하지 않고** 문제 목록만 낸다 | 문제 목록 또는 "통과" |
| 3. 수정 | Opus 5.5 | 문제 목록을 받아 **같은 브랜치**에서 고치고, 8절 검사를 **다시** 통과시킨 뒤 커밋한다. 고치지 않는 항목은 이유를 적는다 | 수정 커밋 + 항목별 처리 결과 |
| 4. 재검증 | Gemini4 Neon Medium | 3의 수정분과 처리 결과를 다시 검토한다 | "통과" 또는 새 문제 목록 |
| 5. PR·합치기 | 김경민 | 통과하면(또는 3회차 미통과 뒤 절충안을 반영하면) PR을 올리고 설명에 검증 결과를 적은 뒤 합친다(아래 "PR 설명 표기") | |

- **통과 기준:** "꼭 고침"이 0개면 통과다. "권장"만 남으면 Opus 5.5가 고치거나 안 고치는 이유를 적고, 재검증 없이 PR로 간다.
- **검증 기준:** 2절 문서 우선순위(`docs/api.md` → `db/schema.md` → 폴더 `AGENTS.md`), 3절 폴더 담당, 4절 브랜치·PR·계약 변경 규칙, 7절 보안 규칙, 8절 "다 됐다"의 기준, 폴더별 규칙(예: 코드 값은 한글로 표시, 버튼 44px 이상, TourAPI 사진 저작권), 그리고 버그·빠진 처리(로딩·오류·빈 결과).
- **문제 목록 형식:** 한 줄에 하나씩 `파일:줄 | 무엇이 문제인가 | 근거(문서·절) | 꼭 고침 / 권장`. 근거 문서를 댈 수 없는 취향 문제는 "권장"으로 둔다.
- **부르는 방법:** Claude Code가 Antigravity CLI로 Gemini를 **계획 모드(파일 수정 불가)**로 직접 부른다. 질문에는 읽을 문서(위 검증 기준의 문서)와 `git diff main...<브랜치>` 결과를 넣고, 터미널 명령 대신 파일을 직접 읽게 한다.
  `agy --model gemini-4-neon-medium --mode plan --print-timeout 600s -p "<검증 요청>"`
  Claude Code를 쓸 수 없을 때는 김경민이 같은 내용을 Gemini에 붙여 넣고 결과를 옮겨 준다.
- **검증 AI가 파일을 고쳤을 때:** 검증 앞뒤로 `git status`를 비교한다. 바뀐 것이 있으면 그 내용을 쓰지 않고 `git restore .`(새로 생긴 파일은 `git clean -n`으로 확인 후 `git clean -f`)로 되돌린 뒤 목록만 다시 받는다. 11/29에 검증 AI가 `main` 작업 폴더를 직접 고쳐 여러 폴더가 섞이는 바람에 PR을 다시 나눈 적이 있다.
- **계약 문서를 바꿔야 한다는 지적**(`docs/api.md`, `db/schema.md`, `codes.js`)은 그 자리에서 고치지 않고, 아래 "계약 변경" 절차로 따로 한다.
- **2~4단계는 최대 3번** 반복한다. 3번째 검증에도 통과하지 못하면 **작업을 멈추고** 김경민에게 남은 항목을 보고한다. 그 뒤에는 김경민이 정한 **절충안**대로만 고치고, 다시 검증하지 않고 PR로 간다.
- **PR 설명 표기:** 통과면 `검증: Gemini 통과(N회차)`. 3번 뒤 절충안으로 가면 `검증: Gemini 3회차 미통과 → 김경민 절충안으로 진행(남은 항목: … / 절충안: …)`.

### 계약 변경 (docs/api.md, db/schema.md, codes.js)

1. 바꾸기 전에 팀 채팅에 "무엇을, 왜" 한 줄로 알린다.
2. 브랜치 `contract/...`에서 문서(맨 위 "문서 버전" 표에 한 줄 추가)와, 필요한 경우 세 곳의 `codes.js`를 **한 PR**로 고친다. 최상위에서 `npm run check:codes`로 세 복사본이 원본과 같은지 확인한다.
3. 영향을 받는 두 담당이 모두 동의해야 한다 (API: 프론트+백엔드, 스키마: 백엔드+DB). 2인 팀이라 늘 두 사람이 다 걸리므로, 상대가 PR에 동의 댓글(또는 Approve)을 남긴 뒤 **김경민이 합친다**.
4. 합친 뒤 각자 자기 폴더의 코드를 같은 날 고친다.
5. 필드를 **지우거나 이름을 바꾸는 것**은 11/30(월) 코딩 시작 뒤 금지. 추가만 한다.

### 서로 기다리지 않기

| 언제까지 | 무엇을 | 누가 |
| --- | --- | --- |
| 11/29(일) | `docs/api.md`, `db/schema.md`, 세 곳의 `codes.js` 확정, `travel_dev` 데이터 완비 **(끝남)** | DB(팀장) |
| 11/30(월) | 프론트는 `VITE_USE_MOCK=true`로 가짜 응답(`frontend/src/mocks/`)을 써서 작업 | 프론트 |
| 11/30(월) 저녁 | 로컬 서버에서 `docs/api.md` 3절의 기본 GET API(health·auth/me·추천·여행지 검색·상세·records/me)와 로그인 API가 동작. 추천 글 GET·관리자 API는 12/1(화) | 백엔드 |
| 12/1(화)부터 | 프론트는 `VITE_USE_MOCK=false`로 실제 서버에 연결. **화 저녁 기능 마감**, 수 테스트, 목·금 보완, 토 최종 테스트, 일 발표 | 프론트 |

### 공용 자원 사용 규칙

- **DB:** DB에 직접 접속하는 사람은 백엔드 담당(`dev_be`)과 DB 담당(`dev_db`)뿐이고, 둘 다 `travel_dev`에만 접속한다. 프론트 담당은 DB에 접속하지 않는다(11/30(월) 가짜 응답, 12/1(화)부터 개발 서버 `travel-api-dev`). `travel_prod`는 DB 담당(시연 데이터)과 클라우드타입 시연 서버(`travel-api`)만 쓴다. 클라우드타입 개발 서버(`travel-api-dev`)는 `travel_dev`를 쓴다.
- **데이터 쓰기 권한:** 원본은 `db/schema.md` "2-1. 누가 무엇을 쓰나(CRUD)". `places`·`restaurants`·`stays`는 **DB 담당의 스크립트**와 **백엔드 관리자 API**(`role: "admin"`)만 쓴다. `users`·`records`(여행 앨범)·`blogLinks`는 **백엔드 API만** 쓴다(DB 스크립트는 시연 계정·관리자 지정만 예외). 12/4(금) `travel_prod` 반영 뒤에는 여행지 수정을 관리자 화면에서만 한다(CSV 재가져오기·기존 여행지 `fetch details`·`fetch images --all` 금지, 새 여행지 추가에만 스크립트 사용).
- **패키지:** 폴더마다 `package.json`과 `package-lock.json`이 따로 있다. 자기 폴더에서만 `npm install` 한다. 남의 폴더의 lock 파일을 커밋하지 않는다.
- **패키지 추가:** 각 폴더 `AGENTS.md`에 적힌 패키지 외에 새로 추가하면 PR 설명에 이유를 적는다.

## 5. 이름 규칙 (세 폴더 공통)

| 대상 | 규칙 | 예 |
| --- | --- | --- |
| 언어 | JavaScript(ESM, `import`/`export`). TypeScript 쓰지 않음 | |
| JSON·DB 필드 | camelCase 영어 | `priceMin`, `isPublic`, `visitedAt` |
| 코드 값 | `db/schema.md`의 영문 코드만. 한글은 화면 표시에서만 | `purpose: "photo"` (O), `"사진·감성"` (X) |
| id | API에서는 문자열 `id`. `_id`는 백엔드·DB 코드 안에서만 | |
| 컬렉션 | 복수형(한 단어는 소문자, 두 단어는 camelCase) | `places`, `records`, `blogLinks` |
| React 컴포넌트·페이지 파일 | PascalCase `.jsx` | `PlaceCard.jsx`, `ResultPage.jsx` |
| 그 밖의 JS 파일 | camelCase `.js` | `client.js`, `score.js`, `fetchTourApi.js` |
| 환경 변수 | 대문자 스네이크. 화면 쪽은 `VITE_`로 시작 | `MONGODB_URI`, `VITE_API_URL` |
| 사용자에게 보이는 글 | 한국어. 오류 문구는 API의 `message`를 그대로 보여준다 | |
| 코드 주석 | 한국어, "왜"만 짧게 | |

## 6. 실행 환경

| 항목 | 값 |
| --- | --- |
| Node.js | 24.x (LTS). `.nvmrc`와 `engines`로 고정 |
| 패키지 관리자 | npm만 (yarn, pnpm 섞지 않음) |
| 로컬 화면 주소 | `http://localhost:5173` (Vite 기본) |
| 로컬 서버 주소 | `http://localhost:4000` |
| 시간대 | 날짜 비교는 한국 시간(Asia/Seoul) 기준 |
| 배포 | 화면: **Vercel**(`main`에 합치면 자동 배포, PR마다 미리보기) / 서버: **클라우드타입**(개발 `travel-api-dev`, 시연 `travel-api`) / DB: **MongoDB Atlas**(`travel_dev`, `travel_prod`) |

### 기술 스택 버전 (고정, 2026-11-29 기준 npm 최신 안정판)

세 폴더가 같은 버전을 쓴다. `package.json`에는 아래 버전을 **정확히**(앞에 `^`, `~` 없이) 적는다. 기간 중에는 올리지 않는다(보안 패치만 예외).

| 영역 | 패키지 | 버전 | 쓰는 폴더 |
| --- | --- | --- | --- |
| 실행 환경 | Node.js | 24.x (LTS) | 전체 |
| 실행 환경 | npm | 11.x (Node 24에 포함) | 전체 |
| 화면 | `react`, `react-dom` | 19.3.1 | frontend |
| 화면 이동 | `react-router` | 7.18.7 | frontend |
| 빌드 | `vite` | 8.4.0 | frontend |
| 빌드 | `@vitejs/plugin-react` | 6.3.0 | frontend |
| 스타일 | `tailwindcss`, `@tailwindcss/vite` | 4.3.5 | frontend |
| 서버 | `express` | 5.3.0 | backend |
| DB(ODM) | `mongoose` | 9.13.1 | backend |
| DB(드라이버) | `mongodb` | 7.9.1 | db (mongoose 9.13 안의 드라이버와 같은 7.9 계열) |
| 로그인 | `bcryptjs` | 3.0.3 | backend, db |
| 로그인 | `jsonwebtoken` | 9.0.3 | backend |
| 서버 | `cors` | 2.8.6 | backend |
| 서버 | `express-rate-limit` | 8.7.5 | backend |
| 이미지 | `cloudinary` | 2.11.0 | backend |
| 데이터 | `csv-parse` | 7.0.3 | db |
| 데이터 | `csv-stringify` | 6.9.0 | db |
| 테스트 | `vitest` | 5.1.2 | backend |
| 코드 규칙 | `eslint` | 10.16.0 | 최상위 |
| 코드 규칙 | `@eslint/js` | 10.0.1 | 최상위 |
| 코드 규칙 | `eslint-plugin-react-hooks` | 7.1.1 | 최상위 |
| 코드 규칙 | `globals` | 17.14.0 | 최상위 |
| 코드 모양 | `prettier` | 3.10.1 | 최상위 |

일부러 고른 것:
- **`react-router`는 7**: 8(2026-06 출시)이 있지만 AI 코딩 도구와 자료가 7 기준이 많고, 8에서는 `react-router-dom` 패키지가 없어졌다. 7에서도 `react-router-dom`이 아니라 **`react-router`**에서 import 한다.
- **`dotenv`를 쓰지 않는다**: Node 24의 `--env-file` 옵션으로 `.env`를 읽는다. 패키지가 하나 줄고 버전 관리할 것도 준다.
- **Express 5**: `async` 핸들러에서 난 오류가 자동으로 오류 처리 미들웨어로 넘어간다(4와 다름). AI가 Express 4 방식(`try/catch` 감싸기 라이브러리)으로 쓰지 않게 한다.
- **Tailwind 4**: `tailwind.config.js`가 없다. CSS의 `@theme`로 설정한다(`frontend/AGENTS.md`).

외부 서비스 (패키지가 아니라 버전을 고를 수 없거나 11/30(월) 오전에 확인할 것):

| 서비스 | 버전·플랜 | 비고 |
| --- | --- | --- |
| 한국관광공사 TourAPI | **11/29 확인함(KorService2)** (서비스 이름 예: KorService1/KorService2) | 확인한 값을 이 표와 `db/AGENTS.md` 6절에 적는다. 서비스 버전이 바뀌면 오퍼레이션·필드 이름이 달라질 수 있다 |
| MongoDB Atlas | 무료 M0, 서버 버전은 Atlas 기본값 | 드라이버 7.9(mongoose 9.13 포함)가 지원하는 버전이면 됨. 직접 올리지 않는다 |
| Cloudinary | 무료 플랜, Upload API `v1_1` | 업로드 주소 `https://api.cloudinary.com/v1_1/<cloudName>/image/upload` |
| Vercel (화면) | 무료(Hobby) 플랜, Node 24로 빌드 | `engines`로 지정 |
| 클라우드타입 (서버) | 무료(프리티어): 서비스 4개, 메모리 1GB, 임시 디스크. **매일 1회 자동 중지, 예고 없는 중단 가능** | Node 버전은 배포 화면에서 고른다. 공식 문서에는 20까지만 적혀 있어 **11/30(월) 오전에 24 선택 가능 여부 확인**(`backend/AGENTS.md` 4-1절). 고정 바깥 IP는 문서에서 확인되지 않음 |
| 카카오 지도 JavaScript SDK (선택) | 11/30(월) 확인 | 쓰게 되면 이 표에 적는다 |

### 버전 관리 규칙

- 폴더마다 `.npmrc`(`save-exact=true`, `engine-strict=true`)를 둔다. `npm install 패키지`를 해도 정확한 버전으로 적히고, Node 버전이 맞지 않으면 설치가 멈춘다.
- 최상위 `.nvmrc`(`24`)와 각 `package.json`의 `"engines": { "node": "24.x" }`로 Node 버전을 고정한다. Vercel(화면)도 `engines`를 보고 Node 24로 빌드한다. 클라우드타입(서버)은 배포 화면에서 Node 24를 고른다. 24가 없으면 `backend/AGENTS.md` 4-1절의 대체 방법을 따른다.
- `package-lock.json`은 **반드시 커밋**한다. 저장소를 받은 뒤나 lock 파일이 바뀐 PR을 합친 뒤에는 `npm install`이 아니라 **`npm ci`**로 설치한다(lock 파일 그대로 설치).
- 패키지 추가·버전 변경은 그 폴더 담당만, 별도 PR(`chore/<폴더>-deps`)로 한다. PR 설명에 이유와 바꾼 버전을 적고 이 표도 같은 PR에서 고친다(이 표 수정은 팀장 승인).
- 최상위에서 `npm run check:versions`로 확인한다. 검사하는 것: 표에 없는 패키지, `^`·`~`가 붙은 버전, 표와 다른 버전, 다른 폴더용 패키지("쓰는 폴더" 열), lock 파일에 실제로 설치된 버전, `engines`·`.npmrc`·`.nvmrc`. 이 표의 "쓰는 폴더" 열도 검사에 쓰이므로 `frontend`·`backend`·`db`·`최상위` 이름을 그대로 쓴다.
- 보안 패치(`npm audit`에서 high 이상)만 기간 중 올릴 수 있다. 메이저 버전은 올리지 않는다.
- AI 도구에게: 위 표에 없는 패키지를 추가하거나 버전을 바꾸지 않는다. 필요하면 코드를 쓰지 말고 사람에게 알린다. 예시 코드는 위 버전 기준으로 쓴다(React 19, React Router 7, Vite 8, Express 5, Mongoose 9, Tailwind 4).

### 환경 변수 전체 목록 (이 이름만 쓴다)

| 폴더 | 이름 | 설명 |
| --- | --- | --- |
| frontend | `VITE_API_URL` | 서버 주소. 로컬 `http://localhost:4000` |
| frontend | `VITE_USE_MOCK` | `true`면 가짜 응답 사용 |
| backend | `MONGODB_URI` | DB 주소(경로에 `travel_dev` 또는 `travel_prod`) |
| backend | `JWT_SECRET` | 32자 이상 무작위 문자열 |
| backend | `JWT_EXPIRES_IN` | `1d` |
| backend | `CLIENT_URL` | 허용할 화면 주소, 여러 개면 쉼표로 구분(끝에 `/` 없이). 시연 서버 `travel-api`는 `https://team-project-silk.vercel.app,https://team-project-git-main-kyungmin-36d9.vercel.app`(운영 주소 + Vercel `main` 보조 주소, 12/5). 바꾼 뒤에는 클라우드타입에서 다시 배포해야 적용된다 |
| backend | `CLIENT_URL_PATTERN` | (개발 서버 `travel-api-dev`만) Vercel 미리보기 주소를 허용할 정규식. 예: `^https://team-project-[a-z0-9-]+\.vercel\.app$`(Vercel 화면 프로젝트 이름이 `team-project`일 때). 시연 서버에는 넣지 않는다 |
| backend | `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Cloudinary |
| backend | `PORT` | 로컬 실행 포트, 기본 4000 |
| db | `MONGODB_URI` | 스크립트가 쓸 DB 주소 |
| db | `TOURAPI_KEY` | 공공데이터포털 인증키(디코딩 키) |
| db | `DEMO_PASSWORD` | 시연 계정 비밀번호 |
| db | `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | TourAPI 사진을 Cloudinary로 복사할 때(`npm run copy-images`, `db/schema.md` v7). 백엔드와 같은 계정 값 |
| frontend (선택) | `VITE_KAKAO_MAP_KEY` | 카카오 지도 JavaScript 키. 지도 표시를 할 때만. 브라우저에 보이는 공개용 키라 카카오 콘솔에서 도메인을 제한한다 |

`.env`는 절대 커밋하지 않는다. 폴더마다 값을 비운 `.env.example`만 커밋한다. `.env`는 `dotenv` 없이 Node의 `--env-file` 옵션으로 읽는다(각 폴더 `package.json` scripts).

### 발급·가입 목록 (11/29 일 신청, Vercel·클라우드타입은 11/30 월 오전)

승인에 시간이 걸릴 수 있는 것부터 신청한다. 발급받은 값은 팀 비밀 메모에만 적고, 각자 `.env`와 배포 환경 변수(화면은 Vercel, 서버는 클라우드타입)에 넣는다.

| 순서 | 서비스 | 받는 것 | 들어가는 환경 변수 | 담당 | 비고 |
| --- | --- | --- | --- | --- | --- |
| 1 | 공공데이터포털 ([data.go.kr](https://www.data.go.kr)) "한국관광공사_국문 관광정보 서비스" 활용 신청 | 인증키(일반 인증키, **디코딩** 키 사용) | `TOURAPI_KEY` (db) | DB | 신청 후 키가 실제로 동작하기까지 시간이 걸릴 수 있어 가장 먼저 신청. 개발 계정은 하루 호출 수 제한 |
| 2 | 공공데이터포털 "비짓제주 관광정보 Open API" 활용 신청 | 인증키 | (제주 보충용, 필요해지면 `db/.env`에 이름을 정해 추가) | DB | 제주 소개·운영 정보 보충용. 선택 |
| 3 | 공공데이터포털 "관광지 집중률 방문자 추이 예측" 활용 신청 | 인증키 | (시간 남으면) | DB | 혼잡도 표시용. 선택 |
| 4 | 공공데이터포털 "전국관광지정보표준데이터" | 파일 내려받기 | 없음 | DB | 키 없이 파일로 받을 수 있음. 보충 데이터 |
| 5 | MongoDB Atlas ([mongodb.com/atlas](https://www.mongodb.com/atlas)) | 무료 M0 클러스터, DB 계정별 접속 주소 | `MONGODB_URI` (backend, db) | DB | 계정 구성은 `db/AGENTS.md` "Atlas 설정" |
| 6 | Cloudinary ([cloudinary.com](https://cloudinary.com)) | Cloud name, API Key, API Secret | `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` (backend, db) | 백엔드 | 무료 플랜. API Secret은 백엔드 `.env`·클라우드타입과 DB 담당 `db/.env`(TourAPI 사진 복사)에만 |
| 7 | Vercel ([vercel.com](https://vercel.com)) | GitHub로 로그인, **화면 프로젝트 1개**(이름 `team-project`, Root Directory `frontend`). 웹 주소에 밑줄을 쓸 수 없어 저장소 이름 `team_project`와 달리 하이픈 | 없음 (화면 환경 변수를 여기에 등록) | 프론트 | 무료(Hobby) |
| 7-2 | 클라우드타입 ([cloudtype.io](https://cloudtype.io)) | GitHub로 로그인, 서비스 2개(`travel-api-dev`, `travel-api`), 서브 디렉토리 `backend` | 없음 (서버 환경 변수를 여기에 등록) | 백엔드 | 무료는 매일 1회 자동 중지. 시연 기간(12/2 수~12/6 일) 유료(Hobby) 전환 여부를 팀이 결정 |
| 8 | GitHub ([github.com](https://github.com)) | 저장소, 팀원 초대 | 없음 | 팀장 | 비공개면 Settings → Collaborators로 초대 |
| 9 | Figma ([figma.com](https://www.figma.com)) | 팀 파일 1개, 팀원 초대 | 없음 | 프론트 | 학생이면 교육용 플랜 확인 |
| 10 | 카카오 Developers ([developers.kakao.com](https://developers.kakao.com)) | 앱 등록 → JavaScript 키, 사이트 도메인 등록 | `VITE_KAKAO_MAP_KEY` (frontend) | 프론트 | **선택**(지도 표시할 때만). 도메인에 `http://localhost:5173`과 Vercel 화면 주소 등록 |
| 11 | 아고다 파트너스, 마이리얼트립 파트너 | 제휴 링크 | 없음 | 백엔드 | **선택**(숙소 제휴 링크). 가입 승인 필요 |

직접 만드는 값 (발급받지 않음):

| 환경 변수 | 만드는 방법 | 담당 |
| --- | --- | --- |
| `JWT_SECRET` | `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` 결과. 개발용과 배포용을 다르게 | 백엔드 |
| `DEMO_PASSWORD` | 12자 이상 무작위 문자열 | DB |

키가 필요 없는 것: 네이버 지도·카카오맵 **검색 링크**(예약·길찾기 버튼)는 주소만 만들면 되므로 가입이 필요 없다.

## 7. 반드시 지킬 보안 규칙

- 비밀 값(DB 주소, JWT 비밀키, Cloudinary 비밀키, TourAPI 키)을 코드·커밋·채팅·PR 설명에 쓰지 않는다.
- 화면 코드(`frontend/`)에는 비밀 값을 넣지 않는다. `VITE_` 값은 사용자 브라우저에 그대로 보인다.
- 비밀번호는 bcryptjs 해시로만 저장. `passwordHash`는 어떤 응답에도 넣지 않는다.
- 사용자 글(후기)을 HTML로 넣지 않는다(`dangerouslySetInnerHTML` 금지).
- 남의 기록을 고치거나 지울 수 없게 서버에서 작성자를 확인한다.

## 8. "다 됐다"의 기준

PR을 올리면 GitHub Actions(`.github/workflows/checks.yml`)가 아래 1~4번과 백엔드 테스트·화면 빌드를 자동으로 다시 돌린다. 실패하면 합칠 수 없으니, 올리기 전에 내 컴퓨터에서 먼저 돌려 본다.

PR을 올리기 전에:

1. **최상위에서** `npm run lint`가 통과한다(ESLint·Prettier는 최상위에만 설치. 폴더 안에서 실행하면 찾지 못함).
2. 테스트가 있는 폴더(backend)는 그 폴더에서 `npm test`가 통과한다.
3. 최상위에서 `npm run check:codes`가 통과한다(`codes.js` 세 복사본 = `db/schema.md` 원본).
4. 최상위에서 `npm run check:versions`가 통과한다(폴더별 `package.json`·lock 파일 = 아래 "기술 스택 버전" 표).
5. 응답·요청 형식이 `docs/api.md`의 예시와 필드 이름까지 같다.
6. `.env`나 비밀 값이 변경 목록에 없다.
7. PR 설명에 무엇을 했는지, 어떻게 확인했는지 2~3줄로 적는다.
8. (백엔드 외) 4절 "AI 작업 흐름"의 Gemini 검증을 통과했거나 3회차 미통과 뒤 김경민이 정한 절충안을 반영했고, PR 설명에 4절 "PR 설명 표기"대로 적었다.
