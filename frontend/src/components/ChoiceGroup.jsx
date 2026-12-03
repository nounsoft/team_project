// 코드 표(codes.js)에서 하나를 고르는 버튼 묶음. required가 아니면 다시 누르면 선택이 풀린다
// layout: wrap(줄바꿈 칩) · row(모두 한 줄, 같은 너비) · tile(아이콘 위·글자 아래 큰 칸)
const LAYOUTS = {
  wrap: 'flex flex-wrap gap-2',
  row: 'grid gap-1.5 sm:gap-2',
  tile: 'grid grid-cols-3 gap-1.5 sm:grid-cols-5 sm:gap-2', // 360px에선 5칸이면 글자가 넘쳐 3칸
};
const BUTTONS = {
  wrap: 'rounded-full px-4',
  row: 'flex flex-wrap items-center justify-center gap-x-1 rounded-full px-1 text-sm leading-tight break-keep sm:text-base',
  tile: 'flex min-h-20 flex-col items-center justify-center gap-1 rounded-xl px-1 text-xs leading-tight break-keep sm:text-sm',
};

export default function ChoiceGroup({
  label,
  options,
  value,
  onChange,
  required = false,
  step,
  icons = {},
  layout = 'wrap',
}) {
  const entries = Object.entries(options);
  return (
    <fieldset className="space-y-2">
      <legend className="flex items-center gap-2 font-semibold">
        {step && (
          <span
            aria-hidden="true"
            className={`grid size-6 place-items-center rounded-full text-xs ${
              required ? 'bg-primary text-white' : 'bg-gray-200 text-gray-600'
            }`}
          >
            {step}
          </span>
        )}
        {label}
        {!required && <span className="text-sm font-normal text-gray-500">(선택)</span>}
      </legend>
      <div
        className={LAYOUTS[layout]}
        style={
          layout === 'row'
            ? { gridTemplateColumns: `repeat(${entries.length}, minmax(0, 1fr))` }
            : undefined
        }
      >
        {entries.map(([code, text]) => {
          const selected = value === code;
          return (
            <button
              key={code}
              type="button"
              aria-pressed={selected}
              onClick={() => onChange(selected && !required ? '' : code)}
              className={`min-h-11 border transition ${BUTTONS[layout]} ${
                selected
                  ? 'border-primary bg-primary/10 font-semibold text-primary ring-2 ring-primary/30'
                  : 'border-gray-200 bg-white hover:bg-gray-50'
              } ${selected && layout === 'tile' ? '-translate-y-0.5 shadow-md' : ''}`}
            >
              {icons[code] && (
                <span
                  aria-hidden="true"
                  className={layout === 'tile' ? 'text-2xl' : layout === 'wrap' ? 'mr-1' : ''}
                >
                  {icons[code]}
                </span>
              )}
              {text}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
