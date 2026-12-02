import rateLimit from 'express-rate-limit';
import { ApiError } from '../utils/errors.js';

function handler(_req, _res, next) {
  next(new ApiError(429, 'TOO_MANY_REQUESTS', '요청이 너무 많습니다. 잠시 후 다시 시도해 주세요'));
}

/** 가입·로그인(POST /api/auth/signup·login) — 15분당 IP별 20회 */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  handler,
});

/** 앨범 작성 — 1시간 20건 */
export const writeLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  handler,
});
