// 세 폴더의 codes.js가 db/schema.md "codes.js 원본"과 글자까지 같은지 검사한다.
// 사용: npm run check:codes  (다르면 종료 코드 1)
import { readFileSync, existsSync } from 'node:fs';

const SCHEMA = 'db/schema.md';
const COPIES = [
  'frontend/src/constants/codes.js',
  'backend/src/constants/codes.js',
  'db/scripts/lib/codes.js',
];
// Windows 줄바꿈(CRLF)과 끝 공백 차이는 무시한다
const normalize = (text) => text.replace(/\r\n/g, '\n').trim();

const schema = readFileSync(SCHEMA, 'utf8').replace(/\r\n/g, '\n');
const section = schema.split('### codes.js 원본')[1];
const block = section?.match(/```js\n([\s\S]*?)```/);
if (!block) {
  console.error(`실패: ${SCHEMA}에서 "codes.js 원본" 코드 블록을 찾지 못했습니다.`);
  process.exit(1);
}
const original = normalize(block[1]);

let failed = false;
for (const path of COPIES) {
  if (!existsSync(path)) {
    console.error(`실패: ${path} 가 없습니다. ${SCHEMA}의 "codes.js 원본"을 복사해 만드세요.`);
    failed = true;
    continue;
  }
  const copy = normalize(readFileSync(path, 'utf8'));
  if (copy !== original) {
    const a = original.split('\n');
    const b = copy.split('\n');
    const line = a.findIndex((l, i) => l !== b[i]);
    const at = line === -1 ? a.length : line;
    console.error(`실패: ${path} 가 원본과 다릅니다 (${at + 1}번째 줄).`);
    console.error(`  원본: ${a[at] ?? '(없음)'}`);
    console.error(`  사본: ${b[at] ?? '(없음)'}`);
    failed = true;
  } else {
    console.log(`통과: ${path}`);
  }
}
if (failed) {
  console.error(
    `\n원본(${SCHEMA})을 고친 뒤 세 파일에 똑같이 복사하세요. 사본만 고치면 안 됩니다.`,
  );
  process.exit(1);
}
console.log('\n세 파일 모두 원본과 같습니다.');
