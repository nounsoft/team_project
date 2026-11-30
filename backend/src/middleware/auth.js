import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { ApiError } from '../utils/errors.js';

async function loadUserFromToken(req) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) return null;
  const token = header.slice(7);
  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return null;
  }
  // 토큰만 믿지 않고 DB에서 다시 읽음
  const user = await User.findById(payload.sub);
  if (!user) return null;
  return user;
}

/** requireAuth({ allowBlocked: true }) — 차단돼도 DELETE 앨범은 통과 */
export function requireAuth(options = {}) {
  const { allowBlocked = false } = typeof options === 'object' ? options : {};
  return async (req, _res, next) => {
    const user = await loadUserFromToken(req);
    if (!user) {
      throw new ApiError(401, 'UNAUTHORIZED', '로그인이 필요합니다');
    }
    if (user.isBlocked && !allowBlocked) {
      throw new ApiError(403, 'FORBIDDEN', '이용이 제한된 계정입니다');
    }
    req.user = { id: String(user._id), nickname: user.nickname, role: user.role };
    next();
  };
}

/** 토큰이 맞고 차단되지 않았으면 req.user, 아니면 null로 계속 */
export async function optionalAuth(req, _res, next) {
  const user = await loadUserFromToken(req);
  if (user && !user.isBlocked) {
    req.user = { id: String(user._id), nickname: user.nickname, role: user.role };
  } else {
    req.user = null;
  }
  next();
}

/** requireAuth 뒤에서 role === admin 확인 */
export async function requireAdmin(req, _res, next) {
  const user = await User.findById(req.user.id);
  if (!user || user.role !== 'admin') {
    throw new ApiError(403, 'FORBIDDEN', '관리자만 할 수 있습니다');
  }
  next();
}
