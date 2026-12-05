# team_project · 발자국

> 발자국: 가본 곳은 빼고, 나에게 맞는 다음 여행지를 찾아주는 맞춤형 여행 가이드

연령대·여행 목적·동행을 고르면 전국 여행지와 근처 맛집·숙소(블로그 연결)·1인 1박 예상 비용을 추천하는 여행지 소개 사이트입니다. 회원은 다녀온 곳을 여행 앨범(이야기·사진·주변 맛집·숙소)으로 남기고, 공개하면 추천 글이 됩니다. 관리자가 전체를 관리합니다. 2인 팀(프론트·DB·팀장 김경민, 백엔드 김찬주), 7일 프로젝트입니다.

## 구성

| 폴더 | 내용 | 배포 | 담당 |
| --- | --- | --- | --- |
| `frontend/` | 화면 (React 19, React Router 7, Vite 8, Tailwind 4) | Vercel | 프론트 담당 |
| `backend/` | 서버 (Node 24, Express 5, Mongoose 9) | 클라우드타입 (개발 `travel-api-dev`, 시연 `travel-api`) | 백엔드 담당 |
| `db/` | 스키마 설계, 데이터 수집·입력 스크립트 | 배포 안 함 (각자 컴퓨터에서 실행) | DB 담당·팀장 |
| `docs/` | 기본계획서, API 명세 | | 팀장 |

DB는 MongoDB Atlas(`travel_dev`, `travel_prod`), 사진은 Cloudinary, 여행정보는 한국관광공사 TourAPI를 씁니다.

## 처음 한 번 할 일

1. GitHub 계정의 아이디를 팀장에게 알리고, 저장소 초대 메일이 오면 수락합니다.
2. GitHub → Settings → Emails에서 **"Keep my email addresses private"**를 켭니다. 공개 저장소라 커밋에 적힌 메일이 공개됩니다.
3. [Node.js 24 (LTS)](https://nodejs.org)를 설치합니다. 버전은 `.nvmrc`에 고정되어 있습니다.
4. 내려받고 설치합니다.

```bash
git clone https://github.com/nounsoft/team_project.git
cd team_project
npm ci                     # 최상위: ESLint·Prettier·검사 명령
cd <내 담당 폴더> && npm ci  # 각 폴더에 package.json이 생긴 뒤
```

5. 내 담당 폴더의 `.env.example`을 복사해 `.env`를 만들고, 값은 팀 비밀 메모에서 받아 넣습니다. `.env`는 절대 커밋하지 않습니다.

## 먼저 읽을 문서

| 문서 | 내용 |
| --- | --- |
| [`docs/기본계획서.md`](docs/기본계획서.md) | 범위·기능·일정·역할·리스크·GitHub 작업 방법 |
| [`AGENTS.md`](AGENTS.md) | 사람·AI 공통 작업 규칙 (담당 범위, 이름 규칙, 버전, 환경 변수, 보안) |
| `frontend/AGENTS.md`, `backend/AGENTS.md`, `db/AGENTS.md` | 폴더별 작업 규칙 |
| [`docs/api.md`](docs/api.md) | API 명세 (프론트·백엔드 공통 약속) |
| [`db/schema.md`](db/schema.md) | DB 스키마·코드 값·계산 규칙 (백엔드·DB 공통 약속) |

AI 코딩 도구(Claude Code, Cursor, Codex, Copilot)는 `AGENTS.md`·`CLAUDE.md`를 자동으로 읽도록 연결되어 있습니다.

## 작업 방법 (요약)

`main`에는 직접 올릴 수 없습니다. 작업 하나마다 브랜치를 만들고 PR로 합칩니다. 자세한 내용은 기본계획서 "GitHub 작업 방법"을 봅니다.

```bash
git switch main && git pull                 # 1. 최신 받기
git switch -c feat/fe-result-page           # 2. 브랜치 (종류/폴더-내용)
# ... 내 폴더만 수정 ...
git add frontend/ && git commit -m "feat: 추천 결과 화면 추가"
git push -u origin feat/fe-result-page      # 3. 올리기
gh pr create --base main --fill             # 4. PR → 승인(백엔드: 김경민 또는 김찬주, 그 밖: 김경민) → 합치기
```

## 검사 명령 (최상위에서)

| 명령 | 하는 일 |
| --- | --- |
| `npm run lint` | 코드 규칙 검사 (ESLint) |
| `npm run format` | 코드 모양 정리 (Prettier) |
| `npm run check:versions` | 폴더별 `package.json`·lock 파일이 `AGENTS.md` 버전표와 같은지 |
| `npm run check:codes` | `codes.js` 세 사본이 `db/schema.md` 원본과 같은지 |

PR을 올리면 GitHub Actions가 위 검사와 백엔드 테스트·화면 빌드를 자동으로 돌립니다. 실패하면 합칠 수 없습니다.

## 주소

| 대상 | 주소 | 연결된 서버·DB |
| --- | --- | --- |
| 화면 (시연) | https://team-project-silk.vercel.app (`team-project.vercel.app`은 다른 사람이 쓰고 있어 Vercel이 `-silk`를 붙였습니다) | 시연 서버 → `travel_prod` |
| 화면 (`main` 보조 주소) | https://team-project-git-main-kyungmin-36d9.vercel.app (Vercel이 `main` 배포마다 붙이는 주소. 운영과 같은 화면) | 시연 서버 → `travel_prod`. 시연 서버 `CLIENT_URL`에 운영 주소와 함께 등록(12/5) |
| 화면 (PR 미리보기) | PR마다 Vercel이 만드는 `https://team-project-<해시>.vercel.app` 주소(PR 화면의 Vercel 체크·댓글에 표시) | 개발 서버 → `travel_dev` |
| 서버 (개발 `travel-api-dev`) | https://port-0-travel-api-dev-mx3bk712a9380685.sel3.cloudtype.app | `travel_dev` |
| 서버 (시연 `travel-api`) | https://port-0-travel-api-mx3bk712a9380685.sel3.cloudtype.app | `travel_prod` |
| 와이어프레임 (Figma) | (작성 후 기입) | |

- 서버 상태 확인: 각 서버 주소 뒤에 `/api/health`를 붙여 열면 `{"data":{"ok":true}}`가 나옵니다. 클라우드타입 무료 플랜은 하루 한 번 멈출 수 있으니 시연 직전에 확인합니다.
- 클라우드타입은 자동 배포가 꺼져 있습니다. `backend/`를 고친 PR을 합친 뒤에는 콘솔에서 두 서비스 각각 "설정" 탭 맨 아래 "배포하기"를 누릅니다. 화면(Vercel)은 `main`에 합치면 자동으로 배포됩니다.

### 시연·테스트 계정

| 어디서 | 계정 | 비밀번호 |
| --- | --- | --- |
| 시연 화면(`travel_prod`) | 시연 계정 `demo1@demo.travel-guide.kr`(여행러버), `demo2@demo.travel-guide.kr`(주말여행) | 팀 비밀 메모(`DEMO_PASSWORD`) |
| 시연 화면(`travel_prod`) | 관리자 계정 | 팀 비밀 메모 |
| 내 컴퓨터 가짜 응답 모드(`VITE_USE_MOCK=true`) | `demo@example.com` | `password1234` (가짜 응답 전용. 새로고침하면 바꾼 내용이 사라집니다) |
