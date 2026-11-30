import app from './app.js';
import { connectDB } from './db.js';

const port = Number(process.env.PORT) || 4000;

try {
  await connectDB();
  app.listen(port, () => {
    console.log(`API listening on :${port}`);
  });
} catch (err) {
  console.error('DB 연결 실패 — 프로세스를 종료합니다', err);
  process.exit(1);
}
