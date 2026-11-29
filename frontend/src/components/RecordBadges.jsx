// 내 앨범의 공개 상태 표시
export default function RecordBadges({ record }) {
  return (
    <span className="inline-flex flex-wrap gap-1 text-xs">
      <span
        className={`rounded-full px-2 py-0.5 ${record.isPublic ? 'bg-primary/10 text-primary' : 'bg-gray-100 text-gray-600'}`}
      >
        {record.isPublic ? '공개(추천 글)' : '비공개'}
      </span>
      {record.isHiddenByAdmin && (
        <span className="rounded-full bg-red-50 px-2 py-0.5 text-red-700">관리자가 숨김</span>
      )}
    </span>
  );
}
