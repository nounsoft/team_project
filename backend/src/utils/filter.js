import mongoose from 'mongoose';

/**
 * sanitizeFilter=true일 때 $ 연산자 객체만 감싼다.
 * 예: { placeId: trusted({ $ne: null }) }, { _id: trusted({ $in: ids }) }
 */
export function trusted(value) {
  return mongoose.trusted(value);
}
