import mongoose from 'mongoose';

/** sanitizeFilter=true여도 서버가 만든 $in·$ne·$regex 조건을 쓰려면 trusted 필요 */
export function trusted(filter) {
  return mongoose.trusted(filter);
}
