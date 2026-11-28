// 저장소 전체 코드 규칙. 최상위에서 npm run lint 로만 실행한다(폴더 안에는 ESLint를 설치하지 않음).
import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';

export default [
  {
    ignores: ['**/node_modules/**', '**/dist/**', '**/.vercel/**', '**/coverage/**', 'db/data/**'],
  },
  js.configs.recommended,
  {
    languageOptions: { ecmaVersion: 'latest', sourceType: 'module' },
    rules: {
      // 대문자로 시작하는 이름(JSX에서 쓰는 컴포넌트)과 _로 시작하는 이름은 "안 씀" 경고에서 뺀다
      'no-unused-vars': ['error', { varsIgnorePattern: '^[A-Z_]', argsIgnorePattern: '^_' }],
    },
  },
  // 서버·스크립트: Node 환경
  {
    files: ['backend/**/*.{js,mjs}', 'db/**/*.{js,mjs}', 'scripts/**/*.{js,mjs}', '*.{js,mjs}'],
    languageOptions: { globals: globals.node },
  },
  // 화면: 브라우저 환경 + JSX + React Hooks 규칙
  {
    files: ['frontend/**/*.{js,jsx}'],
    languageOptions: {
      globals: globals.browser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    plugins: { 'react-hooks': reactHooks },
    rules: reactHooks.configs.recommended.rules,
  },
  // 설정 파일(vite.config.js 등)은 Node에서 실행됨
  { files: ['frontend/*.{js,mjs}'], languageOptions: { globals: globals.node } },
  // 테스트(Vitest)
  { files: ['backend/tests/**/*.{js,mjs}'], languageOptions: { globals: { ...globals.node } } },
];
