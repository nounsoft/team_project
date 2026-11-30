import { afterEach, describe, expect, it } from 'vitest';
import {
  validateEmailValue,
  validateImageUrl,
  validateRatingValue,
  validateVisitedAtValue,
} from '../src/middleware/validate.js';
import { ApiError } from '../src/utils/errors.js';
import { todayKst } from '../src/utils/date.js';

function expectReject(fn) {
  try {
    fn();
    expect.unreachable('should throw');
  } catch (err) {
    expect(err).toBeInstanceOf(ApiError);
    expect(err.status).toBe(400);
    expect(err.code).toBe('VALIDATION_ERROR');
  }
}

describe('validate', () => {
  afterEach(() => {
    delete process.env.CLOUDINARY_CLOUD_NAME;
  });

  it('별점 0·6·3.5 거부', () => {
    expectReject(() => validateRatingValue(0));
    expectReject(() => validateRatingValue(6));
    expectReject(() => validateRatingValue(3.5));
  });

  it('email 객체 거부 (NoSQL 인젝션)', () => {
    expectReject(() => validateEmailValue({ $gt: '' }));
  });

  it('미래 날짜 거부', () => {
    expectReject(() => validateVisitedAtValue('2099-01-01'));
    // 오늘은 통과
    validateVisitedAtValue(todayKst());
  });

  it('남의 Cloudinary 주소 거부', () => {
    process.env.CLOUDINARY_CLOUD_NAME = 'our-cloud';
    expectReject(() => validateImageUrl('https://res.cloudinary.com/other/image/upload/v1/x.webp'));
    validateImageUrl(
      'https://res.cloudinary.com/our-cloud/image/upload/v1/travel-guide/records/a.webp',
    );
  });
});
