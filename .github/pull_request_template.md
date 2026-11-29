## 무엇을 했나

<!-- 2~3줄. 예: 추천 결과 화면(ResultPage)과 PlaceCard 추가. 가짜 응답으로 확인 -->

## 어떻게 확인했나

<!-- 예: npm run dev 후 /results?age=20s&purpose=photo 접속, 카드 6개 표시 확인 -->

## 종류

- [ ] 일반 작업 (한 폴더만)
- [ ] 계약 변경 (`docs/api.md`, `db/schema.md`, `codes.js`) → 팀 채팅에 먼저 알렸고, 상대 담당이 동의 댓글(또는 Approve)을 남긴 뒤 김경민이 합친다

## 올리기 전 확인 (최상위 AGENTS.md "다 됐다의 기준")

- [ ] 한 PR에 한 폴더만 고쳤다 (계약 변경 PR, 규칙 문서끼리 맞추는 문서 PR은 예외)
- [ ] 아침과 올리기 직전에 `main`을 합쳤다
- [ ] 최상위에서 `npm run lint` 통과
- [ ] backend를 고쳤다면 backend에서 `npm test` 통과
- [ ] 최상위에서 `npm run check:codes` 통과 (`codes.js`를 만들었거나 고쳤다면 필수)
- [ ] 최상위에서 `npm run check:versions` 통과 (`package.json`이나 lock 파일이 바뀌었다면 필수)
- [ ] 요청·응답 필드 이름이 `docs/api.md` 예시와 같다 (API를 쓰거나 만든 경우)
- [ ] 변경 목록에 `.env`나 비밀 값이 없다
- [ ] (백엔드 외) Gemini 검증을 통과했거나 3회차 미통과 뒤 김경민 절충안을 반영했고, 위 "어떻게 확인했나"에 `검증: Gemini 통과(N회차)`(3회차 미통과면 김경민 절충안과 남은 항목)를 적었다 (최상위 AGENTS.md 4절 "AI 작업 흐름")
- [ ] 다른 담당의 폴더를 고쳤다면, 그 폴더 담당을 리뷰어로 지정했다
