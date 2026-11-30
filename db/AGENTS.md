# db/AGENTS.md (DB 담당 폴더)

> **작업 전에 읽을 파일 (모두 연 뒤에 코드를 쓴다)**
> 1. `../AGENTS.md`: 공통 규칙(담당 범위, 이름 규칙, 동시 작업·계약 변경 절차, 환경 변수, 발급 목록)
> 2. `schema.md`: 이 폴더의 원본. 스크립트가 넣는 데이터는 필드 이름·타입·코드 값까지 이 문서와 같아야 한다 → `scripts/lib/codes.js`는 "codes.js 원본"의 복사본
> 3. 이 파일
>
> 충돌하면 `schema.md` → 이 파일 순서로 따른다. 이 폴더 밖의 파일은 고치지 않는다(읽기만). DB 담당이 프론트 담당을 겸하지만, 화면 작업은 따로 `frontend/` PR로 `frontend/AGENTS.md`를 따른다.
>
> **작업 흐름:** 구현은 Opus 5.5(추론 강도 중간), 검증은 Gemini4 Neon Medium이 하고, 문제가 나오면 Opus 5.5가 고친 뒤 Gemini가 다시 검증한다(최상위 `AGENTS.md` 4절 "AI 작업 흐름", 백엔드 외 모든 PR에 적용).

## 1. 맡은 일

- Atlas 관리: 데이터베이스 `travel_dev`·`travel_prod`, 팀원별 DB 계정, Network Access
- `schema.md` 관리(계약 문서. 바꿀 때는 최상위 `AGENTS.md` "계약 변경" 절차 + `schema.md` 맨 위 "이 문서를 바꿀 때 함께 확인할 곳" 표의 해당 줄을 같은 PR에서 모두 반영)
- 데이터 수집·정리: TourAPI·지자체 데이터 → `places`, `restaurants`, `stays`
- 태그·가격 입력(공유 스프레드시트) → CSV → DB
- 데이터 검수, 시연 계정·데이터 준비

## 1-1. 발급·가입 (11/29 일, 끝남, DB 담당. 위에서부터 순서대로)

| 순서 | 서비스 | 받는 것 | 넣는 곳 |
| --- | --- | --- | --- |
| 1 | 공공데이터포털 "한국관광공사_국문 관광정보 서비스" 활용 신청 | 인증키. **디코딩** 키를 쓴다(인코딩 키를 쓰면 이중 인코딩으로 인증 오류가 나기 쉬움) | `db/.env`의 `TOURAPI_KEY` |
| 2 | 공공데이터포털 "비짓제주 관광정보 Open API" (선택) | 인증키 | 필요해지면 `db/.env`에 이름을 정해 추가하고 `.env.example`에도 적는다 |
| 3 | 공공데이터포털 "관광지 집중률 방문자 추이 예측" (schema.md v8 혼잡도) | 활용 신청만(인증키는 1번과 같은 `TOURAPI_KEY`를 그대로 씀) | 승인되면 `npm run fetch -- crowd` (7절 ③-4) |
| 4 | 공공데이터포털 "전국관광지정보표준데이터" | 파일 내려받기(키 없음) | `db/data/`에 원본 파일을 두지 말고 필요한 행만 CSV로 옮긴다 |
| 5 | MongoDB Atlas | 클러스터·데이터베이스·DB 계정(10절) | 계정별 접속 주소를 팀 비밀 메모에 적어 각 담당에게 전달 |
| - | (직접 생성) `DEMO_PASSWORD` | 12자 이상 무작위 문자열 | `db/.env` |

- 공공데이터포털 키는 신청 후 실제로 동작하기까지 시간이 걸릴 수 있다. 가장 먼저 신청하고, 그동안 스프레드시트 수작업 입력으로 진행한다.
- **`TOURAPI_KEY`는 `db/.env`에만 둔다.** 백엔드·프론트·배포 서비스(Vercel·클라우드타입)에 주지 않는다.
- (v7) TourAPI 사진을 Cloudinary로 복사하려면 `db/.env`에 `CLOUDINARY_CLOUD_NAME`·`CLOUDINARY_API_KEY`·`CLOUDINARY_API_SECRET`(백엔드와 같은 계정 값)을 넣는다. Cloudinary 패키지는 쓰지 않고 Node `fetch`로 Upload API를 부른다.
- `db/`는 배포하지 않으므로 배포 서비스에 등록할 값이 없다.

## 2. 데이터 쓰기 범위 (중요)

| 컬렉션 | 이 폴더 스크립트 |
| --- | --- |
| `places`, `restaurants`, `stays` | 쓴다. 이 폴더 스크립트와 백엔드 관리자 API만 쓴다(`schema.md` 2-1절). 스크립트는 `isHidden`을 바꾸지 않는다(관리자 몫). 12/4(금) `travel_prod` 반영 뒤에는 CSV 재가져오기와 기존 여행지에 대한 `fetch details`를 하지 않는다(관리자가 고친 값을 덮어씀). 새 여행지만 `places.csv`에 남겨 `details` → `images` |
| `users`, `records` | 쓰지 않는다. 예외: `seedDemo.js`가 이메일이 `@demo.travel-guide.kr`로 끝나는 시연 계정과 그 기록만 만들고 지운다. 관리자 지정(`role: "admin"`)은 `scripts/setAdmin.js`(12/1 화, 이메일을 받아 그 계정만 바꿈)로만 한다 |
| `blogLinks` | 쓰지 않는다(백엔드 관리자 API만) |

- 컬렉션을 통째로 지우는 코드(`drop`, 조건 없는 `deleteMany({})`) 금지
- 다시 실행해도 결과가 같게 만든다(upsert). 스크립트를 두 번 돌려도 데이터가 두 배가 되면 안 된다.
- 다시 수집할 때 사람이 넣은 값(`ages`, `purposes`, `companions`, `fee`, `priceMin`, `priceMax`, `priceDate`, `summary`, `restaurantIds`, `stayIds`)을 덮어쓰지 않는다. TourAPI에서 오는 필드만 `$set` 한다.

## 3. 사용 패키지

버전은 최상위 `AGENTS.md` "기술 스택 버전" 표가 원본이다. `package.json`에 정확한 버전으로 적는다.

| 패키지 | 버전 |
| --- | --- |
| `mongodb` (기본 드라이버) | 7.9.1 (백엔드 mongoose 9.13 안의 드라이버와 같은 7.9 계열) |
| `bcryptjs` | 3.0.3 (시연 계정 비밀번호, 백엔드와 같은 버전·cost 10) |
| `csv-parse` | 7.0.3 |
| `csv-stringify` | 6.9.0 |

`dotenv`는 쓰지 않는다. 스크립트는 `node --env-file=.env scripts/…`로 실행한다(`.env`가 없으면 바로 오류가 나서 실수를 막음).
`package.json`에 `"engines": { "node": "24.x" }`. 같은 폴더에 `.npmrc`(`save-exact=true`, `engine-strict=true`). 패키지를 설치하거나 바꾼 뒤에는 최상위에서 `npm run check:versions`.
**Mongoose를 쓰지 않는다**, `backend/`의 파일을 import 하지 않는다. 두 폴더가 서로 얽히지 않게 하기 위해서다. 서버 호출은 Node 기본 `fetch`.

`package.json`: `"type": "module"`, scripts: `fetch`(`node --env-file=.env scripts/fetchTourApi.js`), `import`(`node --env-file=.env scripts/importCsv.js`), `seed`(`node --env-file=.env scripts/seedDemo.js`), `set-admin`(`node --env-file=.env scripts/setAdmin.js`, 사용: `npm run set-admin -- --email <이메일> [--revoke] [--dry-run]`), `copy-images`(`node --env-file=.env scripts/copyImages.js`, 사용: `npm run copy-images -- [--dry-run] [--prod] [--limit 10]`), `test`(`node --test`). 린트는 최상위에서 `npm run lint`(이 폴더에 ESLint를 설치하지 않음). 인자는 `npm run fetch -- candidates --region gangwon`처럼 `--` 뒤에 붙인다

## 4. 폴더와 파일

```text
db/
├── AGENTS.md
├── schema.md                원본 스키마 (계약 문서)
├── package.json
├── .env.example             MONGODB_URI= / TOURAPI_KEY= / DEMO_PASSWORD= / CLOUDINARY_*=
├── data/                    공유 스프레드시트에서 내려받은 CSV (커밋함)
│   ├── places.csv
│   ├── restaurants.csv
│   ├── stays.csv
│   ├── candidates/          지역별 여행지 후보 CSV, 추천안(recommended.csv 기본 34곳, recommended-extra.csv 확장 98곳) (커밋함)
│   └── cache/               TourAPI 원본 응답 저장 (커밋하지 않음, .gitignore)
└── scripts/
    ├── lib/
    │   ├── connect.js       getDb(): 접속 + 안전장치 (5절)
    │   ├── codes.js         db/schema.md "codes.js 원본"을 그대로 복사 (직접 수정 금지)
    │   ├── tourapi.js       TourAPI 호출 + cache 저장 (6절)
    │   ├── csv.js           readCsv, writeCsv, splitList("a|b" → ["a","b"]), joinList
    │   ├── validate.js      문서 하나를 schema.md 규칙으로 검사, 틀린 줄 번호와 이유를 모아 반환
    │   └── cloudinary.js    TourAPI 사진 복사용 서명·원격 업로드·주소 교체 (schema.md v7)
    ├── (tests/lib.test.js)  위 검사·변환·안전장치 테스트 (db/tests/)
    ├── fetchTourApi.js      후보 수집, 상세·주변 맛집·숙소 채우기, 추가 사진(images) (7절)
    ├── importCsv.js         태그·가격 CSV → DB (8절)
    ├── setAdmin.js          이메일 하나를 관리자(role: admin)로 지정·해제
    ├── copyImages.js        TourAPI 사진을 Cloudinary travel-guide/tourapi/로 복사하고 DB 주소 교체 (7절 ③-3, schema.md v7)
    └── seedDemo.js          시연 계정·기록·후기 (9절)
```

## 5. 접속과 안전장치 (`scripts/lib/connect.js`)

- `MONGODB_URI` 경로의 DB 이름을 읽어 실행할 때마다 `대상 DB: travel_dev`처럼 먼저 출력한다.
- DB 이름이 `travel_prod`면 명령에 `--prod`가 없을 때 아무것도 쓰지 않고 종료한다.
- 쓰기 전에 몇 건을 넣고, 바꾸고, 건너뛸지 출력하고, `--dry-run`이면 쓰지 않고 거기서 멈춘다.
- 모든 스크립트는 `--dry-run`을 지원한다. 처음에는 반드시 `--dry-run`으로 확인한다.

## 6. TourAPI 호출 (`scripts/lib/tourapi.js`)

> **2026-11-29 실제 호출로 확인함:** 서비스 `한국관광공사_국문 관광정보 서비스_GW`(엔드포인트 `https://apis.data.go.kr/B551011/KorService2`, 개발계정 자동승인, 24개월). 오퍼레이션 `areaBasedList2`(목록), `detailCommon2`(상세), `locationBasedList2`(좌표 주변), `searchKeyword2`(이름 검색), `detailImage2`(추가 사진. `imageYN=Y` 일반 사진, `imageYN=N` 음식점 메뉴 사진. 2026-11-29 확인: 여행지 4~19장, 맛집 20곳 중 13곳, 숙소 20곳 중 6곳에 있음), 법정동 시·도 코드(`lDongRegnCd`, 제주 `50`), 콘텐츠 유형 관광지 `12`·숙박 `32`·음식점 `39`. 바뀌면 `scripts/lib/tourapi.js` 맨 위 상수만 고친다.
> 상세 응답에는 `cpyrhtDivCd`(사진 저작권 유형)가 있다. 사진을 쓸 때는 화면 하단에 "자료 출처: 한국관광공사"를 표기한다.

- 공통 파라미터: `serviceKey`(=`TOURAPI_KEY`), `MobileOS=ETC`, `MobileApp=TravelGuide`, `_type=json`
- 콘텐츠 유형: 관광지 `12`, 숙박 `32`, 음식점 `39` (문서로 확인)
- 필드 변환: `contentid` → `_id`(문자열), `title` → `name`, `addr1` → `address`, `mapy` → `lat`(숫자), `mapx` → `lng`(숫자), `firstimage` → `image`(없으면 `null`. 여행지·맛집·숙소 모두), `tel` → `tel`(빈 문자열이면 `null`), 상세의 `overview` → `description`(HTML 태그 제거)
- 지역: `REGION_LDONG`의 TourAPI 시·도 코드는 실제 데이터로 확인함. 세종은 `36110`(5자리), 전남광주는 통합 후 새 코드 `12`(주소도 "전남광주통합특별시"). 저장되는 `region`은 항상 `places.csv`의 값
- 하루 호출 한도가 있다. 같은 요청은 `data/cache/`에 저장한 응답을 다시 쓴다(`--refresh`일 때만 새로 호출). 호출 사이에 0.2초 쉰다.
- 키가 없거나 승인 전이면 "TOURAPI_KEY가 없습니다. 스프레드시트 수작업 입력으로 진행하세요"를 출력하고 끝낸다.

## 7. 수집 순서 (`fetchTourApi.js`)

```text
① 후보 수집   npm run fetch -- candidates --region gangwon [--limit 30]           사진 있는 곳 우선 목록
              npm run fetch -- candidates --region jeju --keyword 성산일출봉        이름으로 찾기
              → data/candidates/<지역>[-<키워드>].csv (id, name, address, 사진 있음 여부)
② 사람이 고름  공유 스프레드시트 "places" 탭에 기본 34곳(시·도별 2곳, 전남광주 4곳)을 옮겨 적고 태그·요약을 채움 → places.csv로 내려받기
              (11/29에 반영함) 확장 여행지(최대 98곳: 시·도별 6곳, 전남광주 8곳)를 같은 탭에 더해 최대 132곳. 확장 몫은 태그·요약·입장료 필수, 맛집·숙소 가격은 되는 만큼
              details는 여행지 1곳에 TourAPI를 약 5번 호출한다. 하루 호출 한도(개발 계정)를 넘지 않게 나눠 돌린다(cache 덕분에 다시 돌리면 새 곳만 호출)
③ 상세 채우기  npm run fetch -- details --dry-run   (확인 후 --dry-run 빼고 실행)
③-2 추가 사진 npm run fetch -- images --dry-run    (`images`가 비어 있는 TourAPI 문서만 채움. 직접 입력·이미 사진 있는 문서는 그대로. 전부 다시 받으려면 --all, 12/4(금) travel_prod 반영 뒤에는 쓰지 않음. 확인 후 --dry-run 빼고 실행)
              → places.csv를 먼저 검사(틀리면 아무것도 안 함)하고, 각 id의 상세(소개·주소·좌표·사진·전화)를 받아
                CSV 값(이름·한 줄 소개·태그·입장료 등. CSV가 이김)과 합쳐 places에 upsert. manual-* 행은 건너뜀(⑤에서 넣음)
              → restaurantIds·stayIds가 비어 있으면 가까운 음식점 3곳·숙박 2곳을 골라 restaurants·stays에 upsert하고 id를 채움:
                좌표 검색 3km → 10km로 찾고, 부족하면 같은 시·군·구 목록에서 직선거리로 계산해 채움
                (제주 숙소처럼 좌표 검색에 잘 안 잡히는 곳이 있어서. 2026-11-29 실제 호출로 확인)
              → restaurantIds·stayIds에 id를 직접 적었는데 DB에 없는 맛집·숙소는 TourAPI 상세로 받아 넣음(가격 없는 숙소를 바꿀 때)
              → (schema.md v4) 여행지·맛집·숙소의 추가 사진(`detailImage2`, 맛집은 음식 사진도)을 `images`에 최대 10개 저장(`image`와 같은 주소는 뺌). 호출이 약 1,000번이라 하루 한도를 넘으면 다음 날 이어서 돌린다(cache). 새 문서는 `images: []`·`isHidden: false`로 만든다
              → 새 맛집·숙소는 메뉴·가격 null, 숙소 유형 etc로 저장하고 data/restaurants.csv, data/stays.csv 끝에 추가(가격 입력용)
③-3 Cloudinary로 npm run copy-images -- --dry-run   (schema.md v7. image·images의 관광공사 주소를 우리 Cloudinary travel-guide/tourapi/로 원본 그대로 복사하고 주소를 바꿈. ③·③-2를 다시 돌린 뒤에도 한 번 더. 같은 사진은 같은 이름이라 늘지 않음. 확인 후 --dry-run 빼고 실행)
③-4 혼잡도     npm run fetch -- crowd --dry-run   (schema.md v8 places.crowd. 관광공사 "관광지 집중률 방문자 추이 예측" 활용 신청이 승인돼야 함. 상세 cache의 법정동 코드(lDongRegnCd·lDongSignguCd)와 여행지 이름으로 찾음. 예측은 매일 바뀌니 시연 전날 다시 실행. 확인 후 --dry-run 빼고 실행)
④ 가격 입력    스프레드시트 "restaurants"·"stays" 탭에 메뉴·가격·유형 입력 → CSV로 내려받기
⑤ 반영        npm run import -- --dry-run → npm run import
⑥ 시연 데이터  npm run seed -- --dry-run → npm run seed   (시연 DB는 MONGODB_URI를 seed_prod 주소로 바꾸고 --prod)
```

`region`은 TourAPI 주소로 추정하지 말고 `places.csv`의 `region` 칸(사람이 입력한 코드)을 쓴다.

## 8. CSV 형식 (스프레드시트 열 이름 = 이 표)

- Google 스프레드시트 → 파일 → 다운로드 → CSV. 인코딩 UTF-8, 첫 줄은 열 이름
- 여러 값은 `|`로 구분: `20s|30s` (쉼표 금지)
- 빈 칸 = `null`. 단, 목록 칸(`restaurantIds`·`stayIds`)이 비면 **DB 값을 바꾸지 않는다**(③에서 자동으로 고른 id를 지우지 않기 위해). 금액은 숫자만(`12000`, 쉼표·"원" 금지)
- 코드 값만 쓴다(`photo`, `gangwon`). 스프레드시트에 드롭다운(데이터 확인)을 걸어 오타를 막는다
- 개인정보·키를 넣지 않는다(이 파일들은 GitHub에 올라간다)

| 파일 | 열 (이 순서, 이 이름) |
| --- | --- |
| `places.csv` | `id`, `name`, `region`, `summary`, `ages`, `purposes`, `companions`, `fee`, `hours`, `priceDate`, `restaurantIds`, `stayIds` |
| `restaurants.csv` | `id`, `name`, `menu`, `priceMin`, `priceMax` |
| `stays.csv` | `id`, `name`, `type`, `priceMin`, `priceMax` |

직접 입력하는 곳(TourAPI에 없음)은 `id`를 `manual-<지역코드>-<두 자리 번호>`로 정하고, 표의 열 뒤에 `address`·`lat`·`lng`(여행지는 `description`도) 열을 추가로 채운다(그 행만. 있으면 `tel`·`image`도). 견본 파일은 `data/places.csv`·`restaurants.csv`·`stays.csv`(머리글만).

`importCsv.js` 규칙:
1. 모든 행을 `scripts/lib/validate.js`로 먼저 검사한다. **한 행이라도 틀리면 아무것도 쓰지 않고** 틀린 줄 번호와 이유를 전부 출력한다(예: `places.csv 7행: purposes에 "사진" → 코드가 아님`).
2. `restaurantIds`·`stayIds`에 적힌 id가 DB나 CSV에 없으면 오류.
3. `priceMin > priceMax`면 오류.
4. TourAPI id인데 DB에 아직 없으면 오류(③을 먼저). manual-* 는 새로 만든다.
5. 통과하면 해당 필드만 `$set`(upsert), `updatedAt` 갱신, 새 문서는 `createdAt`도. 맛집·숙소를 먼저 넣고 여행지를 넣는다. 같은 CSV로 다시 실행해도 데이터가 늘지 않는다.

검사 로직 테스트: `db` 폴더에서 `npm test`(`tests/lib.test.js`, DB·TourAPI 접속 없음). PR마다 자동 검사에서도 돈다.

## 9. 시연 데이터 (`seedDemo.js`)

- `node scripts/seedDemo.js --prod` (시연용 DB에 넣을 때), 개발 DB에는 `--prod` 없이
- 시연 계정 2개: `demo1@demo.travel-guide.kr`(닉네임 "여행러버", 20s), `demo2@demo.travel-guide.kr`(닉네임 "주말여행", 40s), 비밀번호는 `DEMO_PASSWORD`를 `bcryptjs.hash(…, 10)`
- 필드는 `schema.md` users·records 그대로(`agreedAt` 포함, `visitedAt`은 `Date`)
- 실행할 때마다 시연 계정의 기록을 먼저 지우고 다시 만든다(시연 계정 것만)
- 공개 후기 여러 개를 서로 다른 여행지에 넣어 상세 화면이 비지 않게 한다. 사진은 넣지 않는다(빈 배열)
- 공개 앨범(추천 글)마다 주변 맛집·숙소 이름과 블로그 주소를 넣는다. 블로그 주소는 지어내지 않고 네이버 블로그 검색 주소를 쓴다. 비공개 앨범 1개와 목록에 없는 여행지(직접 입력) 앨범 1개도 넣어 공개·비공개 차이를 시연한다
- 시연 계정은 `role`을 새로 만들 때만 `user`로 넣고(관리자로 바꿨으면 유지), `isBlocked: false`로 되돌린다

## 10. Atlas 설정 (11/29, 끝남)

| 항목 | 값 |
| --- | --- |
| 클러스터 | 무료 M0 1개 |
| 데이터베이스 | `travel_dev`, `travel_prod` |
| DB 계정 | `dev_be`(백엔드 담당 컴퓨터), `dev_db`(DB 담당 컴퓨터) → `travel_dev` readWrite. 프론트 담당 계정은 만들지 않음 / `app_dev` → `travel_dev` readWrite (클라우드타입 개발 서버 `travel-api-dev` 전용) / `app_prod` → `travel_prod` readWrite (클라우드타입 시연 서버 `travel-api` 전용, 팀원 컴퓨터에 두지 않음) / `seed_prod` → `travel_prod` readWrite (DB 담당만, 시연 데이터용) |
| Network Access | `0.0.0.0/0` (클라우드타입 서버의 고정 바깥 IP가 문서에서 확인되지 않음, 학습용). 그래서 계정 비밀번호는 길고 무작위로 |
| 팀원 초대 | Access Manager: DB 담당(팀장 겸임)과 백엔드 담당을 Project Owner로(DB 담당이 없을 때 대신 설정을 볼 사람) |
| 전달 | 접속 주소는 팀 비밀 메모에만. 채팅·코드 금지 |

## 11. 하지 않는 것

- `backend/`, `frontend/` 파일을 import 하거나 고치기
- `users`·`records`에 시연 계정 외 데이터 쓰기
- 컬렉션 삭제, 조건 없는 대량 삭제
- `schema.md`에 없는 필드를 DB에 넣기(필요하면 계약 변경 PR)
- 저작권이 불분명한 사진 넣기(`image`는 TourAPI 제공 사진만, 없으면 `null`)
- TourAPI 사진을 Cloudinary로 복사할 때 자르기·크기 조정·형식 변환하기(공공누리 제3유형은 변경 금지. 원본 그대로 올린다)

## 12. 일정별 완료 기준

| 날짜 | 완료 기준 |
| --- | --- |
| 11/29(일) | Atlas 준비·계정 전달, `schema.md`·`codes.js` 확정, 공공데이터포털 활용 신청, 스크립트·테스트, 여행지 132곳(기본 34 + 확장 98)·맛집·숙소·가격·추가 사진 `travel_dev` 반영 **(끝남)** |
| 11/30(월) | 프론트·백엔드 담당 태그·소개 검토 요청, `seedDemo.js` 실행(`DEMO_PASSWORD`) |
| 12/1(화) | 관리자 지정(`set-admin`, 회원가입 API가 생긴 뒤) |
| 12/2(수) | 수동 확인 목록 진행·기록, 데이터 검수(태그·가격·사진) |
| 12/3(목) | 버그 확인, 데이터 보완 |
| 12/4(금) | `travel_prod`에 실제 데이터 + 시연 데이터(`--prod`) |
| 12/5(토) | 최종 테스트, 시연 영상, `v1.0` 태그(팀장) |
