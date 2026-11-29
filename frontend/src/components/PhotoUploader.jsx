import { useState } from 'react';
import { errorMessage } from '../api/client.js';
import { getUploadSignature, uploadImage } from '../api/records.js';
import { MAX_PHOTOS, compressImage, thumbUrl } from '../utils/image.js';

// onBusyChange(true/false): 올리는 동안 앨범 폼이 저장 버튼을 잠그도록 알린다(올리는 중 저장하면 그 사진이 빠지므로)
export default function PhotoUploader({ value, onChange, onBusyChange }) {
  const [busy, setBusy] = useState(0);
  const [error, setError] = useState('');

  async function handleFiles(event) {
    const files = [...event.target.files];
    event.target.value = '';
    if (!files.length) return;
    setError('');
    if (value.length + files.length > MAX_PHOTOS) {
      setError(`사진은 ${MAX_PHOTOS}장까지 올릴 수 있습니다`);
      return;
    }
    const uploaded = [];
    setBusy(files.length);
    onBusyChange?.(true);
    try {
      // 사진마다 서명을 새로 받는다(docs/api.md POST /api/uploads/signature)
      for (const file of files) {
        const blob = await compressImage(file);
        uploaded.push(await uploadImage(blob, await getUploadSignature()));
        setBusy((n) => n - 1);
      }
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(0);
      onBusyChange?.(false);
      if (uploaded.length) onChange([...value, ...uploaded]);
    }
  }

  return (
    <div className="space-y-2">
      <ul className="grid grid-cols-3 gap-2 md:grid-cols-5">
        {value.map((img, i) => (
          <li key={img.publicId} className="relative">
            <img
              src={thumbUrl(img.url, 300)}
              alt={`올린 사진 ${i + 1}`}
              className="aspect-square w-full rounded-lg bg-gray-100 object-cover"
            />
            <button
              type="button"
              aria-label={`사진 ${i + 1} 빼기`}
              // 올리는 중에 빼면 업로드가 끝날 때 옛 목록으로 덮여 다시 나타나므로 잠근다
              disabled={Boolean(busy)}
              onClick={() => onChange(value.filter((x) => x !== img))}
              className="absolute top-1 right-1 size-11 rounded-full bg-gray-900/70 text-white disabled:opacity-40"
            >
              ×
            </button>
          </li>
        ))}
      </ul>
      <label
        className={`inline-flex min-h-11 cursor-pointer items-center rounded-lg border border-dashed border-gray-400 px-4 text-sm ${busy || value.length >= MAX_PHOTOS ? 'pointer-events-none opacity-50' : 'hover:bg-gray-50'}`}
      >
        {busy ? `올리는 중… (${busy}장 남음)` : `사진 추가 (${value.length}/${MAX_PHOTOS})`}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          className="sr-only"
          disabled={Boolean(busy) || value.length >= MAX_PHOTOS}
          onChange={handleFiles}
        />
      </label>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
