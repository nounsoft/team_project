import { useState } from 'react';
import { errorMessage } from '../../api/client.js';
import { AGE_GROUPS, COMPANIONS, PURPOSES, REGIONS, STAY_TYPES } from '../../constants/codes.js';
import { input, primary, button } from './ui.js';

// 필드 목록은 docs/api.md 4절 관리자 API 요청 본문 그대로. createOnly = 만들 때만 보냄
const common = [
  { key: 'name', label: '이름', required: true },
  { key: 'address', label: '주소', required: true },
  { key: 'lat', label: '위도(lat)', type: 'number', required: true },
  { key: 'lng', label: '경도(lng)', type: 'number', required: true },
];
const photos = [
  { key: 'tel', label: '전화' },
  { key: 'image', label: '대표 사진 주소(출처가 분명한 것만)' },
  { key: 'images', label: '추가 사진 주소(한 줄에 하나, 최대 10개)', type: 'lines' },
];
const price = [
  { key: 'priceMin', label: '최저가(원)', type: 'number' },
  { key: 'priceMax', label: '최고가(원)', type: 'number' },
];

export const FIELDS = {
  places: [
    {
      key: 'region',
      label: '지역',
      type: 'select',
      options: REGIONS,
      required: true,
      createOnly: true,
    },
    ...common.slice(0, 1),
    { key: 'summary', label: '한 줄 소개(60자)', required: true, maxLength: 60 },
    { key: 'description', label: '상세 소개', type: 'textarea', required: true },
    ...common.slice(1),
    { key: 'ages', label: '연령대', type: 'multi', options: AGE_GROUPS, required: true },
    { key: 'purposes', label: '여행 목적', type: 'multi', options: PURPOSES, required: true },
    { key: 'companions', label: '동행', type: 'multi', options: COMPANIONS, required: true },
    { key: 'hours', label: '운영 시간' },
    { key: 'fee', label: '입장료(원, 0 = 무료)', type: 'number' },
    ...photos,
    { key: 'restaurantIds', label: '맛집 id(쉼표로 구분)', type: 'ids' },
    { key: 'stayIds', label: '숙소 id(쉼표로 구분)', type: 'ids' },
    { key: 'priceDate', label: '가격 조사일', type: 'date' },
  ],
  restaurants: [
    {
      key: 'region',
      label: '지역(id 만들 때만 씀)',
      type: 'select',
      options: REGIONS,
      required: true,
      createOnly: true,
    },
    { key: 'placeId', label: '붙일 여행지 id(선택)', createOnly: true },
    ...common,
    { key: 'menu', label: '대표 메뉴' },
    ...price,
    ...photos,
  ],
  stays: [
    {
      key: 'region',
      label: '지역(id 만들 때만 씀)',
      type: 'select',
      options: REGIONS,
      required: true,
      createOnly: true,
    },
    { key: 'placeId', label: '붙일 여행지 id(선택)', createOnly: true },
    ...common,
    { key: 'type', label: '숙소 유형', type: 'select', options: STAY_TYPES, required: true },
    ...price,
    ...photos,
  ],
};

function toForm(fields, item) {
  return Object.fromEntries(
    fields.map(({ key, type }) => {
      const v = item?.[key];
      if (type === 'multi') return [key, v ?? []];
      if (type === 'lines') return [key, (v ?? []).join('\n')];
      if (type === 'ids') return [key, (v ?? []).join(', ')];
      return [key, v == null ? '' : String(v)];
    }),
  );
}

const split = (text, sep) =>
  text
    .split(sep)
    .map((s) => s.trim())
    .filter(Boolean);

// 화면 입력(문자열) → API 본문. 빈 칸은 null(모름)로 보낸다
function toBody(fields, form) {
  const body = {};
  for (const { key, type, required } of fields) {
    const v = form[key];
    if (type === 'multi') body[key] = v;
    else if (type === 'lines') body[key] = split(v, '\n');
    else if (type === 'ids') body[key] = split(v, ',');
    else if (type === 'number') body[key] = v.trim() === '' ? null : Number(v);
    else body[key] = v.trim() === '' ? (required ? '' : null) : v.trim();
  }
  return body;
}

function validate(fields, body) {
  for (const f of fields) {
    const v = body[f.key];
    if (f.required && (v === '' || v == null || (Array.isArray(v) && !v.length))) {
      return `${f.label}을(를) 입력해 주세요`;
    }
    if (f.type === 'number' && v != null && !Number.isFinite(v)) return `${f.label}은 숫자입니다`;
  }
  if (body.priceMin != null && body.priceMax != null && body.priceMin > body.priceMax) {
    return '최저가가 최고가보다 클 수 없습니다';
  }
  if (body.images?.length > 10) return '추가 사진은 10개까지입니다';
  return '';
}

export default function VenueForm({ kind, item, onSave, onCancel }) {
  const fields = FIELDS[kind].filter((f) => !(item && f.createOnly));
  const [form, setForm] = useState(() => toForm(fields, item));
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  async function submit(event) {
    event.preventDefault();
    const body = toBody(fields, form);
    const problem = validate(fields, body);
    setError(problem);
    if (problem) return;
    if (body.placeId === null) delete body.placeId;
    setSaving(true);
    try {
      await onSave(body);
    } catch (e) {
      setError(errorMessage(e));
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={submit}
      className="space-y-3 rounded-xl border border-primary/40 bg-white p-4"
      noValidate
    >
      <h3 className="font-semibold">{item ? `${item.name} 수정 (${item.id})` : '새로 추가'}</h3>
      <div className="grid gap-3 md:grid-cols-2">
        {fields.map((f) => (
          <label
            key={f.key}
            className={`block space-y-1 ${['textarea', 'lines', 'multi'].includes(f.type) ? 'md:col-span-2' : ''}`}
          >
            <span className="text-sm">
              {f.label}
              {f.required && <span className="text-red-600"> *</span>}
            </span>
            {f.type === 'textarea' || f.type === 'lines' ? (
              <textarea
                value={form[f.key]}
                onChange={(e) => set(f.key, e.target.value)}
                rows={f.type === 'lines' ? 3 : 5}
                className="w-full rounded-lg border border-gray-300 p-3"
              />
            ) : f.type === 'select' ? (
              <select
                value={form[f.key]}
                onChange={(e) => set(f.key, e.target.value)}
                className={input}
              >
                <option value="">고르세요</option>
                {Object.entries(f.options).map(([code, label]) => (
                  <option key={code} value={code}>
                    {label}
                  </option>
                ))}
              </select>
            ) : f.type === 'multi' ? (
              <span className="flex flex-wrap gap-x-4">
                {Object.entries(f.options).map(([code, label]) => (
                  <span key={code} className="inline-flex min-h-11 items-center gap-1">
                    <input
                      type="checkbox"
                      checked={form[f.key].includes(code)}
                      aria-label={`${f.label} ${label}`}
                      onChange={(e) =>
                        set(
                          f.key,
                          e.target.checked
                            ? [...form[f.key], code]
                            : form[f.key].filter((c) => c !== code),
                        )
                      }
                      className="size-5"
                    />
                    {label}
                  </span>
                ))}
              </span>
            ) : (
              <input
                type={f.type === 'date' ? 'date' : 'text'}
                inputMode={f.type === 'number' ? 'decimal' : undefined}
                value={form[f.key]}
                maxLength={f.maxLength}
                onChange={(e) => set(f.key, e.target.value)}
                className={input}
              />
            )}
          </label>
        ))}
      </div>
      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <button type="submit" disabled={saving} className={primary}>
          저장
        </button>
        <button type="button" onClick={onCancel} className={button}>
          취소
        </button>
      </div>
    </form>
  );
}
