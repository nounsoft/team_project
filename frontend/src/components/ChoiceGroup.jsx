// 코드 표(codes.js)에서 하나를 고르는 버튼 묶음. required가 아니면 다시 누르면 선택이 풀린다
export default function ChoiceGroup({ label, options, value, onChange, required = false }) {
  return (
    <fieldset className="space-y-2">
      <legend className="font-semibold">
        {label}
        {!required && <span className="ml-1 text-sm font-normal text-gray-500">(선택)</span>}
      </legend>
      <div className="flex flex-wrap gap-2">
        {Object.entries(options).map(([code, text]) => {
          const selected = value === code;
          return (
            <button
              key={code}
              type="button"
              aria-pressed={selected}
              onClick={() => onChange(selected && !required ? '' : code)}
              className={`min-h-11 rounded-full border px-4 ${
                selected
                  ? 'border-primary bg-primary text-white'
                  : 'border-gray-300 bg-white hover:bg-gray-50'
              }`}
            >
              {text}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
