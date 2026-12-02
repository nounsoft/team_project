import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import app from '../src/app.js';

// DB 없이 돌도록 토큰 없는 /me(401)와 빈 로그인(400)만 쓴다. 제한은 검증보다 먼저 센다
let server;
let base;
beforeAll(async () => {
  server = app.listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${server.address().port}/api/auth`;
});
afterAll(() => new Promise((r) => server.close(r)));

describe('authLimiter', () => {
  it('GET /me는 20번을 넘어도 429가 아니다', async () => {
    for (let i = 0; i < 25; i++) {
      const res = await fetch(`${base}/me`);
      expect(res.status).toBe(401);
    }
  });

  it('POST /login은 21번째부터 429', async () => {
    const post = () =>
      fetch(`${base}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
      });
    for (let i = 0; i < 20; i++) expect((await post()).status).toBe(400);
    const res = await post();
    expect(res.status).toBe(429);
    expect((await res.json()).error.code).toBe('TOO_MANY_REQUESTS');
  });
});
