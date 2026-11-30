// 사이트 로고: 작은 발자국 세 개가 "발자국" 글자로 걸어온다(11/30 시안 3번).
// public/favicon.svg·apple-touch-icon.png도 같은 발바닥 도형이다.
const TOES = [
  [22, 44, 9, 11.5, -24],
  [39, 26, 9.5, 12.5, -8],
  [61, 26, 9.5, 12.5, 8],
  [78, 44, 9, 11.5, 24],
];
const PAD =
  'M50 48c14 0 26 12 28 23 2 10-6 17-16 15-6-1-8-4-12-4s-6 3-12 4c-10 2-18-5-16-15 2-11 14-23 28-23z';

function Paw({ x, y, size, angle, className, opacity }) {
  const c = size / 2;
  return (
    <g
      transform={`rotate(${angle} ${x + c} ${y + c}) translate(${x} ${y}) scale(${size / 100})`}
      className={className}
      opacity={opacity}
    >
      {TOES.map(([cx, cy, rx, ry, r]) => (
        <ellipse key={cx} cx={cx} cy={cy} rx={rx} ry={ry} transform={`rotate(${r} ${cx} ${cy})`} />
      ))}
      <path d={PAD} />
    </g>
  );
}

// 발바닥 하나(다른 화면의 도장·배지용). 색은 className(fill-*)으로
export function PawIcon({ className = 'size-5 fill-primary' }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
      <Paw x={0} y={0} size={100} angle={0} />
    </svg>
  );
}

export default function Logo() {
  return (
    <span className="flex items-center gap-1.5">
      <svg viewBox="0 4 78 68" className="h-8 w-auto" aria-hidden="true">
        <Paw x={2} y={48} size={22} angle={-20} className="fill-accent" opacity={0.45} />
        <Paw x={22} y={28} size={26} angle={-10} className="fill-accent" opacity={0.75} />
        <Paw x={44} y={6} size={32} angle={8} className="fill-primary" />
      </svg>
      <span className="font-logo text-2xl leading-none text-gray-900">발자국</span>
    </span>
  );
}
