// 각 폴더의 package.json·package-lock.json이 AGENTS.md "기술 스택 버전" 표와 같은지 검사한다.
// 사용: npm run check:versions  (다르면 종료 코드 1)
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = process.argv[2] ?? '.'; // 테스트용으로 다른 폴더를 줄 수 있다
const FOLDERS = ['.', 'frontend', 'backend', 'db'];
const LABEL = { '.': '최상위', frontend: 'frontend', backend: 'backend', db: 'db' };
const NODE = '24.x';

const read = (p) => readFileSync(join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const errors = [];
const warns = [];

// 1) 기준표 읽기: | 영역 | `pkg`, `pkg2` | 1.2.3 | 쓰는 폴더 |
const agents = read('AGENTS.md');
const section = agents.split('### 기술 스택 버전')[1]?.split('\n### ')[0] ?? '';
const canon = new Map(); // pkg -> { version, folders:Set }
for (const line of section.split('\n')) {
  const cells = line
    .trim()
    .replace(/^\||\|$/g, '')
    .split('|')
    .map((c) => c.trim());
  const version = cells[2]?.match(/^\d+\.\d+\.\d+$/)?.[0];
  if (cells.length < 4 || !version) continue;
  const folders = new Set(
    Object.entries(LABEL)
      .filter(([, label]) => cells[3].includes(label))
      .map(([dir]) => dir),
  );
  if (cells[3].includes('전체')) FOLDERS.forEach((f) => folders.add(f));
  for (const [, pkg] of cells[1].matchAll(/`([^`]+)`/g)) canon.set(pkg, { version, folders });
}
if (canon.size === 0) {
  console.error('실패: AGENTS.md에서 "기술 스택 버전" 표를 찾지 못했습니다.');
  process.exit(1);
}

// 2) 폴더마다 package.json·lock 검사
for (const dir of FOLDERS) {
  const name = LABEL[dir];
  const pkgPath = join(dir, 'package.json');
  if (!existsSync(join(ROOT, pkgPath))) {
    warns.push(`${name}: package.json이 아직 없습니다(건너뜀).`);
    continue;
  }
  const pkg = JSON.parse(read(pkgPath));
  if (pkg.engines?.node !== NODE)
    errors.push(`${name}: engines.node가 "${pkg.engines?.node ?? '없음'}" → "${NODE}"로`);
  if (!existsSync(join(ROOT, dir, '.npmrc')))
    errors.push(`${name}: .npmrc가 없습니다(save-exact=true, engine-strict=true).`);

  const deps = { ...pkg.dependencies, ...pkg.devDependencies };
  for (const [dep, spec] of Object.entries(deps)) {
    const want = canon.get(dep);
    if (!want)
      errors.push(`${name}: ${dep}는 버전표에 없는 패키지입니다(추가하려면 표부터 고치는 PR).`);
    else if (spec !== want.version)
      errors.push(`${name}: ${dep} "${spec}" → "${want.version}" (^ ~ 없이 정확히)`);
    else if (!want.folders.has(dir))
      errors.push(`${name}: ${dep}는 표에서 이 폴더용이 아닙니다(쓰는 폴더 확인).`);
  }

  const lockPath = join(dir, 'package-lock.json');
  if (Object.keys(deps).length && !existsSync(join(ROOT, lockPath))) {
    errors.push(`${name}: package-lock.json이 없습니다. npm install 후 lock 파일을 커밋하세요.`);
  } else if (existsSync(join(ROOT, lockPath))) {
    const lock = JSON.parse(read(lockPath));
    for (const dep of Object.keys(deps)) {
      const installed = lock.packages?.[`node_modules/${dep}`]?.version;
      const want = canon.get(dep)?.version;
      if (want && installed && installed !== want) {
        errors.push(
          `${name}: lock 파일의 ${dep} ${installed} ≠ ${want}. 해당 폴더에서 npm install 후 lock 파일을 다시 커밋하세요.`,
        );
      }
    }
  }
}

// 3) Node 버전
if (!existsSync(join(ROOT, '.nvmrc')) || read('.nvmrc').trim() !== '24')
  errors.push('최상위 .nvmrc 값이 24가 아닙니다.');
if (process.versions.node.split('.')[0] !== '24')
  warns.push(`지금 Node가 ${process.versions.node}입니다. 24.x로 바꾸세요(nvm use).`);

warns.forEach((w) => console.log(`참고: ${w}`));
if (errors.length) {
  errors.forEach((e) => console.error(`실패: ${e}`));
  console.error(
    '\n버전은 AGENTS.md "기술 스택 버전" 표가 원본입니다. 표를 바꿀 때는 별도 PR(chore/<폴더>-deps)로 팀장 승인을 받으세요.',
  );
  process.exit(1);
}
console.log(`통과: 버전표(${canon.size}개 패키지)와 package.json·lock 파일이 일치합니다.`);
