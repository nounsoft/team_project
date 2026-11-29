import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import ChoiceGroup from '../components/ChoiceGroup.jsx';
import { AGE_GROUPS, COMPANIONS, PURPOSES } from '../constants/codes.js';
import { useAuth } from '../hooks/useAuth.js';

export default function ConditionPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  // 처음엔 "조건 바꾸기"로 넘어온 값 → 없으면 로그인한 사람의 연령대
  const [age, setAge] = useState(params.get('age'));
  const [purpose, setPurpose] = useState(params.get('purpose') ?? '');
  const [companion, setCompanion] = useState(params.get('companion') ?? '');
  const selectedAge = age ?? user?.ageGroup ?? '';

  function submit(event) {
    event.preventDefault();
    const query = new URLSearchParams({ age: selectedAge, purpose });
    if (companion) query.set('companion', companion);
    navigate(`/results?${query}`);
  }

  return (
    <form onSubmit={submit} className="mx-auto max-w-xl space-y-8">
      <h1 className="text-2xl font-bold">어떤 여행을 찾으세요?</h1>
      <ChoiceGroup
        label="연령대"
        options={AGE_GROUPS}
        value={selectedAge}
        onChange={setAge}
        required
      />
      <ChoiceGroup
        label="여행 목적"
        options={PURPOSES}
        value={purpose}
        onChange={setPurpose}
        required
      />
      <ChoiceGroup label="누구와" options={COMPANIONS} value={companion} onChange={setCompanion} />
      <button
        type="submit"
        disabled={!selectedAge || !purpose}
        className="min-h-12 w-full rounded-lg bg-primary font-semibold text-white disabled:opacity-40"
      >
        여행지 추천 받기
      </button>
    </form>
  );
}
