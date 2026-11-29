import ConditionForm from '../components/ConditionForm.jsx';
import { useTitle } from '../hooks/useTitle.js';

export default function ConditionPage() {
  useTitle('조건 선택');
  return (
    <div className="mx-auto max-w-xl space-y-8">
      <h1 className="text-2xl font-bold">어떤 여행을 찾으세요?</h1>
      <ConditionForm />
    </div>
  );
}
