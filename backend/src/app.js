import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import { authLimiter } from './middleware/rateLimit.js';
import { errorHandler, notFound } from './utils/errors.js';
import authRoutes from './routes/auth.js';
import placesRoutes from './routes/places.js';
import recordsRoutes from './routes/records.js';
import uploadsRoutes from './routes/uploads.js';
import adminRoutes from './routes/admin.js';
import wishesRoutes from './routes/wishes.js';

// NoSQL 인젝션 방지
mongoose.set('strictQuery', true);
mongoose.set('sanitizeFilter', true);

const app = express();

const allowedOrigins = (process.env.CLIENT_URL || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);
const originPattern = process.env.CLIENT_URL_PATTERN
  ? new RegExp(process.env.CLIENT_URL_PATTERN)
  : null;

app.use(
  cors({
    origin(origin, cb) {
      // 같은 출처·서버 간 호출·헬스체크는 origin 없음
      if (!origin) return cb(null, true);
      if (allowedOrigins.includes(origin)) return cb(null, true);
      if (originPattern && originPattern.test(origin)) return cb(null, true);
      return cb(null, false);
    },
  }),
);

app.use(express.json({ limit: '100kb' }));
// 클라우드타입 프록시 뒤에서 실제 IP로 rate limit
app.set('trust proxy', 1);

app.get('/api/health', (_req, res) => {
  res.json({ data: { ok: true } });
});

app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/places', placesRoutes);
app.use('/api/records', recordsRoutes);
app.use('/api/uploads', uploadsRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/wishes', wishesRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
