import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { requireAuth } from '../middleware/auth.js';
import { authLimiter } from '../middleware/rateLimit.js';
import { validateLogin, validateSignup } from '../middleware/validate.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/errors.js';
import { toUser } from '../utils/serialize.js';

const router = Router();

function signToken(user) {
  return jwt.sign({ sub: String(user._id), nickname: user.nickname }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '1d',
  });
}

// 제한은 가입·로그인만. /me는 페이지마다 불려서 걸면 정상 사용자도 로그아웃처럼 보인다(api.md 429)
router.post('/signup', authLimiter, validateSignup, async (req, res) => {
  const { email, password, nickname, ageGroup } = req.body;
  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({
    email,
    passwordHash,
    nickname,
    ageGroup,
    agreedAt: new Date(),
    role: 'user',
    isBlocked: false,
  });
  const token = signToken(user);
  res.status(201).json({ data: { token, user: toUser(user) } });
});

router.post('/login', authLimiter, validateLogin, async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+passwordHash');
  // 이메일 없음·비밀번호 틀림 모두 같은 메시지
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new ApiError(401, 'INVALID_CREDENTIALS', '이메일 또는 비밀번호가 올바르지 않습니다');
  }
  if (user.isBlocked) {
    throw new ApiError(403, 'FORBIDDEN', '이용이 제한된 계정입니다');
  }
  const token = signToken(user);
  res.json({ data: { token, user: toUser(user) } });
});

router.get('/me', requireAuth(), async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) {
    throw new ApiError(401, 'UNAUTHORIZED', '로그인이 필요합니다');
  }
  res.json({ data: { user: toUser(user) } });
});

export default router;
