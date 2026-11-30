// TourAPI 사진을 우리 Cloudinary로 복사할 때 쓰는 함수(schema.md v7). 패키지 없이 Upload API를 직접 부른다.
import { createHash } from 'node:crypto';

export const TOURAPI_HOST = 'tong.visitkorea.or.kr';
export const FOLDER = 'travel-guide/tourapi';

export function isTourApiUrl(url) {
  try {
    return new URL(url).host === TOURAPI_HOST;
  } catch {
    return false;
  }
}

// 같은 원본 주소는 늘 같은 public_id → 다시 돌려도 Cloudinary에 사진이 늘지 않는다
export function publicIdFor(url) {
  const key = url.replace(/^http:\/\//, 'https://');
  return `${FOLDER}/${createHash('sha1').update(key).digest('hex').slice(0, 20)}`;
}

// Cloudinary 서명: 파라미터를 이름순으로 "a=1&b=2" + API Secret → SHA-1
export function sign(params, secret) {
  const text = Object.keys(params)
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join('&');
  return createHash('sha1')
    .update(text + secret)
    .digest('hex');
}

// 문서의 image·images에서 TourAPI 주소만 map(원본 → Cloudinary)으로 바꾼다. 바뀐 게 없으면 null
export function replaceUrls(doc, map) {
  const swap = (u) => (u && map.has(u) ? map.get(u) : u);
  const image = swap(doc.image ?? null);
  // 바꾼 뒤 대표 사진과 겹치거나 서로 겹치는 추가 사진은 뺀다(schema.md: image와 겹치지 않음)
  const images = [...new Set((doc.images ?? []).map(swap))].filter((u) => u !== image);
  const same =
    image === (doc.image ?? null) &&
    images.length === (doc.images ?? []).length &&
    images.every((u, i) => u === doc.images[i]);
  return same ? null : { image, images };
}

export function cloudinaryConfig(env = process.env) {
  const { CLOUDINARY_CLOUD_NAME: cloudName, CLOUDINARY_API_KEY: apiKey } = env;
  const apiSecret = env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !apiSecret)
    throw new Error('CLOUDINARY_* 값이 없습니다. db/.env를 확인하세요(.env.example 참고).');
  return { cloudName, apiKey, apiSecret };
}

// 원격 주소를 Cloudinary가 직접 받아 가게 한다(내 컴퓨터로 내려받지 않음). 변환 옵션은 주지 않는다(저작권 제3유형은 변경 금지)
export async function uploadRemote(url, { cloudName, apiKey, apiSecret }) {
  const params = {
    overwrite: 'false',
    public_id: publicIdFor(url),
    timestamp: Math.floor(Date.now() / 1000),
  };
  const body = new URLSearchParams({
    ...params,
    file: url,
    api_key: apiKey,
    signature: sign(params, apiSecret),
  });
  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
    method: 'POST',
    body,
    signal: AbortSignal.timeout(60_000), // 원격 응답이 멈추면 재시도로 넘어가게
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.secure_url) throw new Error(json.error?.message ?? `HTTP ${res.status}`);
  return json.secure_url;
}
