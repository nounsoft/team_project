export const DEFAULT_IMAGE = '/placeholder.svg';
export const MAX_PHOTOS = 20; // db/schema.md records.images
const MAX_BYTES = 5 * 1024 * 1024;
const MAX_SIDE = 1600;

// canvas에 다시 그리면 크기가 줄고 위치 정보(GPS 등 EXIF)도 함께 지워진다
export async function compressImage(file) {
  let bitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error('사진을 읽을 수 없습니다');
  }
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', 0.8));
  if (!blob) throw new Error('사진을 읽을 수 없습니다');
  if (blob.size > MAX_BYTES) throw new Error('사진이 너무 큽니다');
  return blob;
}

export function thumbUrl(url, width = 400) {
  if (!url) return DEFAULT_IMAGE;
  const marker = '/image/upload/';
  // 회원이 올린 사진만 줄여 받는다. TourAPI 사진은 Cloudinary로 옮겨도(travel-guide/tourapi/) 바꾸지 않는다(저작권 제3유형)
  return url.includes(marker) && url.includes('/travel-guide/records/')
    ? url.replace(marker, `${marker}w_${width},c_fill,q_auto,f_auto/`)
    : url;
}
