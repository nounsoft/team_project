export class ApiError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function notFound(req, res, next) {
  next(new ApiError(404, 'NOT_FOUND', '요청한 주소를 찾을 수 없습니다'));
}

export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  if (err instanceof ApiError) {
    return res.status(err.status).json({ error: { code: err.code, message: err.message } });
  }

  // Mongo 중복 키
  if (err?.code === 11000) {
    const key = Object.keys(err.keyPattern ?? {})[0];
    if (key === 'email') {
      return res.status(409).json({
        error: { code: 'EMAIL_TAKEN', message: '이미 가입된 이메일입니다' },
      });
    }
    // blogLinks unique (targetType+targetId+url)
    return res.status(409).json({
      error: { code: 'DUPLICATE', message: '이미 등록된 글입니다' },
    });
  }

  if (err?.name === 'CastError') {
    return res.status(404).json({ error: { code: 'NOT_FOUND', message: '찾을 수 없습니다' } });
  }

  console.error(err);
  return res.status(500).json({
    error: { code: 'SERVER_ERROR', message: '잠시 후 다시 시도해 주세요' },
  });
}
