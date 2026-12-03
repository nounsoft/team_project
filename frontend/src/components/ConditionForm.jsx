import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { AGE_GROUPS, COMPANIONS, PURPOSES } from '../constants/codes.js';
import { useAuth } from '../hooks/useAuth.js';
import ChoiceGroup from './ChoiceGroup.jsx';

// 화면 장식용 아이콘(코드 값은 codes.js 그대로). 연령대는 한 줄에 다 들어가도록 아이콘 없이
const PURPOSE_ICONS = { healing: '🌊', food: '🍜', activity: '🏄', culture: '🏯', photo: '📸' };
const COMPANION_ICONS = { solo: '🙋', friends: '👯', couple: '💑', family: '👪' };

// 연령대·목적·동행을 골라 /results로 보낸다(메인 화면과 조건 선택 화면이 같이 쓴다)
export default function ConditionForm({ className = '' }) {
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
    <form onSubmit={submit} className={`space-y-6 ${className}`}>
      <ChoiceGroup
        label="연령대"
        options={AGE_GROUPS}
        value={selectedAge}
        onChange={setAge}
        required
        step={1}
        layout="row"
      />
      <ChoiceGroup
        label="여행 목적"
        options={PURPOSES}
        value={purpose}
        onChange={setPurpose}
        required
        step={2}
        icons={PURPOSE_ICONS}
        layout="tile"
      />
      <ChoiceGroup
        label="누구와"
        options={COMPANIONS}
        value={companion}
        onChange={setCompanion}
        step={3}
        icons={COMPANION_ICONS}
        layout="row"
      />
      <button
        type="submit"
        disabled={!selectedAge || !purpose}
        className="min-h-12 w-full rounded-xl bg-linear-to-r from-primary to-secondary font-semibold text-white shadow-lg shadow-primary/30 transition disabled:opacity-40 disabled:shadow-none"
      >
        여행지 추천 받기 <span aria-hidden="true">→</span>
      </button>
    </form>
  );
}
