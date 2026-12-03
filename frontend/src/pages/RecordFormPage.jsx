import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { errorMessage } from '../api/client.js';
import { getPlace, searchPlaces } from '../api/places.js';
import { createRecord, getMyRecords, updateRecord } from '../api/records.js';
import ErrorMessage from '../components/ErrorMessage.jsx';
import Loading from '../components/Loading.jsx';
import PhotoUploader from '../components/PhotoUploader.jsx';
import { EXPENSE_CATEGORIES, REGIONS } from '../constants/codes.js';
import { useApi } from '../hooks/useApi.js';
import { formatWon, todayKst } from '../utils/format.js';
import { useTitle } from '../hooks/useTitle.js';

const input = 'min-h-11 w-full rounded-lg border border-gray-300 px-3';
const smallButton =
  'min-h-11 shrink-0 rounded-lg border border-gray-300 px-3 text-sm hover:bg-gray-50 disabled:opacity-40';
const LIMITS = { restaurants: 5, stays: 3 }; // db/schema.md records

function RegionSelect({ value, onChange, allLabel }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} className={input}>
      <option value="">{allLabel}</option>
      {Object.entries(REGIONS).map(([code, label]) => (
        <option key={code} value={code}>
          {label}
        </option>
      ))}
    </select>
  );
}

// 우리 여행지 검색 또는 "목록에 없어요" 직접 입력
function PlacePicker({ form, update }) {
  const [q, setQ] = useState('');
  const [region, setRegion] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  async function search() {
    setError('');
    if (!q.trim()) return setError('여행지 이름을 입력해 주세요');
    try {
      setResult((await searchPlaces({ q: q.trim(), region })).items);
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  if (form.manual) {
    return (
      <div className="space-y-2">
        <input
          value={form.placeName}
          onChange={(e) => update({ placeName: e.target.value })}
          placeholder="여행지 이름 (2~50자)"
          maxLength={50}
          className={input}
        />
        <RegionSelect
          value={form.region}
          onChange={(v) => update({ region: v })}
          allLabel="지역 선택"
        />
        <button type="button" onClick={() => update({ manual: false })} className={smallButton}>
          목록에서 찾기
        </button>
      </div>
    );
  }

  if (form.place) {
    return (
      <div className="flex items-center justify-between gap-2 rounded-lg bg-gray-50 p-3">
        <span>
          <b>{form.place.name}</b> · {REGIONS[form.place.region]}
        </span>
        <button type="button" onClick={() => update({ place: null })} className={smallButton}>
          바꾸기
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              search();
            }
          }}
          placeholder="여행지 이름 검색"
          maxLength={30}
          className={input}
        />
        <button type="button" onClick={search} className={smallButton}>
          검색
        </button>
      </div>
      <RegionSelect value={region} onChange={setRegion} allLabel="전체 지역" />
      {error && <p className="text-sm text-red-600">{error}</p>}
      {result && (
        <ul className="divide-y divide-gray-100 rounded-lg border border-gray-200">
          {result.length === 0 && (
            <li className="p-3 text-sm text-gray-500">검색 결과가 없습니다</li>
          )}
          {result.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => update({ place: p })}
                className="min-h-11 w-full px-3 text-left hover:bg-gray-50"
              >
                {p.name} <span className="text-sm text-gray-500">· {REGIONS[p.region]}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <button type="button" onClick={() => update({ manual: true })} className={smallButton}>
        목록에 없어요 (직접 입력)
      </button>
    </div>
  );
}

// 주변 맛집·숙소: 이름(필수) + 블로그·지도 주소(선택)
function LinkRows({ label, items, max, onChange }) {
  const set = (i, key, value) =>
    onChange(items.map((item, j) => (j === i ? { ...item, [key]: value } : item)));
  return (
    <fieldset className="space-y-2">
      <legend className="font-semibold">
        {label} <span className="text-sm font-normal text-gray-500">(최대 {max}곳)</span>
      </legend>
      {items.map((item, i) => (
        <div key={i} className="flex flex-col gap-2 rounded-lg bg-gray-50 p-2 md:flex-row">
          <input
            value={item.name}
            onChange={(e) => set(i, 'name', e.target.value)}
            placeholder="이름"
            maxLength={50}
            aria-label={`${label} ${i + 1} 이름`}
            className={`${input} md:w-1/3`}
          />
          <input
            value={item.url}
            onChange={(e) => set(i, 'url', e.target.value)}
            placeholder="https:// 블로그·지도 주소 (선택)"
            maxLength={500}
            inputMode="url"
            aria-label={`${label} ${i + 1} 주소`}
            className={input}
          />
          <button
            type="button"
            onClick={() => onChange(items.filter((_, j) => j !== i))}
            className={smallButton}
          >
            빼기
          </button>
        </div>
      ))}
      {items.length < max && (
        <button
          type="button"
          onClick={() => onChange([...items, { name: '', url: '' }])}
          className={smallButton}
        >
          + {label} 추가
        </button>
      )}
    </fieldset>
  );
}

// 여행 경비(schema v8): 항목 + 금액(원), 최대 20개
function ExpenseRows({ items, onChange }) {
  const set = (i, key, value) =>
    onChange(items.map((item, j) => (j === i ? { ...item, [key]: value } : item)));
  const total = cleanExpenses(items).reduce((sum, e) => sum + e.amount, 0);
  return (
    <fieldset className="space-y-2">
      <legend className="font-semibold">
        여행 경비{' '}
        <span className="text-sm font-normal text-gray-500">(선택, 나만 보여요 · 최대 20개)</span>
      </legend>
      {items.map((item, i) => (
        <div key={i} className="flex gap-2 rounded-lg bg-gray-50 p-2">
          <select
            value={item.category}
            onChange={(e) => set(i, 'category', e.target.value)}
            aria-label={`경비 ${i + 1} 항목`}
            className="min-h-11 w-28 shrink-0 rounded-lg border border-gray-300 px-2"
          >
            {Object.entries(EXPENSE_CATEGORIES).map(([code, label]) => (
              <option key={code} value={code}>
                {label}
              </option>
            ))}
          </select>
          <input
            value={item.amount}
            onChange={(e) => set(i, 'amount', e.target.value.replace(/[^0-9]/g, ''))}
            placeholder="금액(원)"
            inputMode="numeric"
            aria-label={`경비 ${i + 1} 금액`}
            className={input}
          />
          <button
            type="button"
            onClick={() => onChange(items.filter((_, j) => j !== i))}
            className={smallButton}
          >
            빼기
          </button>
        </div>
      ))}
      <div className="flex flex-wrap items-center justify-between gap-2">
        {items.length < 20 && (
          <button
            type="button"
            onClick={() => onChange([...items, { category: 'food', amount: '' }])}
            className={smallButton}
          >
            + 경비 추가
          </button>
        )}
        {total > 0 && <span className="text-sm text-gray-600">합계 {formatWon(total)}</span>}
      </div>
    </fieldset>
  );
}

const cleanExpenses = (rows) =>
  rows
    .filter((r) => r.amount !== '')
    .map((r) => ({ category: r.category, amount: Number(r.amount) }));

const cleanRows = (rows) =>
  rows
    .map((r) => ({ name: r.name.trim(), url: r.url.trim() || null }))
    .filter((r) => r.name || r.url);

// 검증 기준은 docs/api.md POST /api/records(서버가 다시 검사한다)
function validate(form) {
  if (form.manual) {
    const name = form.placeName.trim();
    if (name.length < 2 || name.length > 50) return '여행지 이름은 2~50자입니다';
    if (!form.region) return '지역을 골라 주세요';
  } else if (!form.place) {
    return '여행지를 검색해서 고르거나 "목록에 없어요"로 직접 입력해 주세요';
  }
  if (!form.visitedAt) return '방문일을 입력해 주세요';
  if (form.visitedAt > todayKst()) return '방문일은 오늘 이후로 할 수 없습니다';
  if (!form.rating) return '별점을 골라 주세요';
  for (const row of [...cleanRows(form.restaurants), ...cleanRows(form.stays)]) {
    if (!row.name) return '맛집·숙소 이름을 입력해 주세요';
    if (row.url && !row.url.startsWith('https://')) return '주소는 https://로 시작해야 합니다';
  }
  if (cleanExpenses(form.expenses).some((e) => e.amount > 10_000_000))
    return '경비 금액은 1,000만 원까지 입력할 수 있습니다';
  return '';
}

function RecordForm({ initial, fixedPlace, recordId, onSaved }) {
  const navigate = useNavigate();
  const [form, setForm] = useState(initial);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const update = (patch) => setForm((f) => ({ ...f, ...patch }));

  async function submit(event) {
    event.preventDefault();
    if (saving || uploading) return;
    const problem = validate(form);
    setError(problem);
    if (problem) return;

    const body = {
      title: form.title.trim(),
      visitedAt: form.visitedAt,
      rating: form.rating,
      text: form.text,
      images: form.images,
      restaurants: cleanRows(form.restaurants),
      stays: cleanRows(form.stays),
      isPublic: form.isPublic,
      expenses: cleanExpenses(form.expenses),
    };
    if (form.manual) {
      Object.assign(body, { placeId: null, placeName: form.placeName.trim(), region: form.region });
    } else {
      body.placeId = form.place.id;
    }

    setSaving(true);
    try {
      const { record } = recordId ? await updateRecord(recordId, body) : await createRecord(body);
      if (onSaved) onSaved(record);
      else {
        navigate(fixedPlace ? `/places/${fixedPlace.id}` : `/records/${record.id}`, {
          replace: true,
        });
      }
    } catch (e) {
      setError(errorMessage(e));
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="mx-auto max-w-2xl space-y-6" noValidate>
      <h1 className="text-2xl font-bold">{recordId ? '앨범 수정' : '여행 앨범 만들기'}</h1>

      <fieldset className="space-y-2">
        <legend className="font-semibold">여행지</legend>
        {fixedPlace ? (
          <p className="rounded-lg bg-gray-50 p-3">
            <b>{fixedPlace.name}</b> · {REGIONS[fixedPlace.region]}
          </p>
        ) : (
          <PlacePicker form={form} update={update} />
        )}
      </fieldset>

      <label className="block space-y-1">
        <span className="font-semibold">
          제목 <span className="text-sm font-normal text-gray-500">(선택, 50자)</span>
        </span>
        <input
          value={form.title}
          onChange={(e) => update({ title: e.target.value })}
          maxLength={50}
          className={input}
        />
      </label>

      <div className="grid gap-4 md:grid-cols-2">
        <label className="block space-y-1">
          <span className="font-semibold">방문일</span>
          <input
            type="date"
            value={form.visitedAt}
            max={todayKst()}
            onChange={(e) => update({ visitedAt: e.target.value })}
            className={input}
          />
        </label>
        <fieldset className="space-y-1">
          <legend className="font-semibold">별점</legend>
          <div className="flex">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                aria-label={`${n}점`}
                aria-pressed={form.rating === n}
                onClick={() => update({ rating: n })}
                className={`size-11 text-3xl ${n <= form.rating ? 'text-accent' : 'text-gray-300'}`}
              >
                ★
              </button>
            ))}
          </div>
        </fieldset>
      </div>

      <label className="block space-y-1">
        <span className="font-semibold">여행 이야기</span>
        <textarea
          value={form.text}
          onChange={(e) => update({ text: e.target.value })}
          maxLength={3000}
          rows={8}
          className="w-full rounded-lg border border-gray-300 p-3"
        />
        <span className="block text-right text-xs text-gray-500">{form.text.length}/3000</span>
      </label>

      <fieldset className="space-y-2">
        <legend className="font-semibold">사진</legend>
        <PhotoUploader
          value={form.images}
          onChange={(images) => update({ images })}
          onBusyChange={setUploading}
        />
      </fieldset>

      <LinkRows
        label="다녀온 맛집"
        items={form.restaurants}
        max={LIMITS.restaurants}
        onChange={(restaurants) => update({ restaurants })}
      />
      <LinkRows
        label="묵은 숙소"
        items={form.stays}
        max={LIMITS.stays}
        onChange={(stays) => update({ stays })}
      />
      <ExpenseRows items={form.expenses} onChange={(expenses) => update({ expenses })} />

      <label className="flex min-h-11 items-start gap-2">
        <input
          type="checkbox"
          checked={form.isPublic}
          onChange={(e) => update({ isPublic: e.target.checked })}
          className="mt-1 size-5"
        />
        <span>
          공개하기
          <span className="block text-sm text-gray-500">공개하면 추천 글로 모두에게 보입니다</span>
        </span>
      </label>

      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={saving || uploading}
        className="min-h-12 w-full rounded-lg bg-primary font-semibold text-white disabled:opacity-50"
      >
        {saving ? '저장 중…' : uploading ? '사진 올리는 중… 끝나면 저장할 수 있어요' : '저장'}
      </button>
    </form>
  );
}

const toRows = (list) => list.map((x) => ({ name: x.name, url: x.url ?? '' }));

const EMPTY = {
  place: null,
  manual: false,
  placeName: '',
  region: '',
  title: '',
  visitedAt: '',
  rating: 0,
  text: '',
  images: [],
  restaurants: [],
  stays: [],
  isPublic: false,
  expenses: [],
};

// 주소에 따라 세 가지: /places/:id/record(여행지 고정), /records/new, /records/:recordId/edit
// 마이페이지 팝업에서는 주소 대신 props로 받고, 저장하면 onSaved(record)
export default function RecordFormPage(props) {
  const params = useParams();
  const placeId = props.onSaved ? props.placeId : params.id;
  const recordId = props.onSaved ? props.recordId : params.recordId;
  useTitle(props.onSaved ? '내 여행 앨범' : recordId ? '앨범 수정' : '여행 앨범 만들기');
  const { loading, data, error, reload } = useApi(async () => {
    if (placeId) {
      const { place } = await getPlace(placeId);
      const fixedPlace = { id: place.id, name: place.name, region: place.region };
      return { fixedPlace, initial: { ...EMPTY, place: fixedPlace } };
    }
    if (recordId) {
      const r = (await getMyRecords()).items.find((x) => x.id === recordId);
      if (!r) throw new Error('앨범을 찾을 수 없습니다');
      return {
        fixedPlace: null,
        initial: {
          ...EMPTY,
          place: r.placeId ? { id: r.placeId, name: r.placeName, region: r.region } : null,
          manual: !r.placeId,
          placeName: r.placeId ? '' : r.placeName,
          region: r.placeId ? '' : r.region,
          title: r.title,
          visitedAt: r.visitedAt,
          rating: r.rating,
          text: r.text,
          images: r.images,
          restaurants: toRows(r.restaurants),
          stays: toRows(r.stays),
          isPublic: r.isPublic,
          expenses: (r.expenses ?? []).map((e) => ({ ...e, amount: String(e.amount) })),
        },
      };
    }
    return { fixedPlace: null, initial: EMPTY };
  }, [placeId, recordId]);

  if (loading) return <Loading />;
  if (error) return <ErrorMessage message={errorMessage(error)} onRetry={reload} />;
  return (
    <RecordForm
      key={`${placeId}-${recordId}`}
      initial={data.initial}
      fixedPlace={data.fixedPlace}
      recordId={recordId}
      onSaved={props.onSaved}
    />
  );
}
