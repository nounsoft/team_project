// 발바닥 도형(PawIcon)은 발자국 지도·배지 도장에 쓴다. 헤더 로고는 아래 Logo(여자아이).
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

// 사람 맨발 발자국 하나(0 0 10 16)
function Foot(props) {
  return (
    <svg viewBox="0 0 10 16" {...props}>
      <path d="M5.4 5.2c2.6 0 3.9 2.2 3.6 5-.3 3-1.6 5.4-4 5.4S1 13.6 1.3 10.6c.3-2.9 1.6-5.4 4.1-5.4z" />
      <circle cx="2.6" cy="2.9" r="1.45" />
      <circle cx="5" cy="1.7" r="1.1" />
      <circle cx="7" cy="2.1" r=".95" />
      <circle cx="8.6" cy="3.3" r=".8" />
    </svg>
  );
}

// 폴짝 뛰는 양갈래 리본 여자아이(12/3 시안 2-1번). 머리 중심이 (0,0). public/favicon.svg도 같은 그림이다
function Girl({ transform }) {
  const skin = '#ffe3cf';
  const limb = '#ffd4b8';
  const hair = '#6b3f2a';
  return (
    <g transform={transform}>
      <path
        d="M-9 -3 Q-21 -13 -20.5 -2 Q-19 4 -10 2 Z M9 -3 Q21 -13 20.5 -2 Q19 4 10 2 Z"
        fill={hair}
      />
      <path
        d="M-3 19.5 L-5.2 24 M3 19.5 L6.2 23 M-4.6 12.5 L-10.5 6.5 M4.6 12.5 L10.8 7"
        stroke={limb}
        strokeWidth="3.3"
        strokeLinecap="round"
      />
      <ellipse cx="-5.6" cy="25" rx="2.5" ry="1.7" fill="#ef4444" />
      <ellipse cx="6.9" cy="24" rx="2.5" ry="1.7" fill="#ef4444" transform="rotate(-20 6.9 24)" />
      <circle cx="-10.8" cy="6.2" r="2.1" fill={skin} />
      <circle cx="11.1" cy="6.7" r="2.1" fill={skin} />
      <path d="M-5 10.5 Q0 9 5 10.5 L9 19.5 Q0 22.5 -9 19.5 Z" className="fill-accent" />
      <path d="M-3 10.3 Q0 12.6 3 10.3" fill="#fff" />
      <circle cx="0" cy="-0.5" r="12" fill={hair} />
      <ellipse cx="0" cy="2.5" rx="9.8" ry="9" fill={skin} />
      <ellipse cx="-3.9" cy="4.2" rx="1.8" ry="2.3" fill="#2b1d16" />
      <ellipse cx="3.9" cy="4.2" rx="1.8" ry="2.3" fill="#2b1d16" />
      <circle cx="-3.3" cy="3.3" r=".75" fill="#fff" />
      <circle cx="4.5" cy="3.3" r=".75" fill="#fff" />
      <ellipse cx="-6.6" cy="7" rx="1.9" ry="1.15" fill="#ff9eb5" />
      <ellipse cx="6.6" cy="7" rx="1.9" ry="1.15" fill="#ff9eb5" />
      <path d="M-1.7 7.3 Q0 10 1.7 7.3 Z" fill="#e8505b" />
      <path
        d="M-10 2 Q-9.5 -7.5 0 -8 Q9.5 -7.5 10 2 Q7.5 -1.2 5 -.4 Q2.6 -3.6 0 -1.6 Q-2.6 -3.6 -5 -.4 Q-7.5 -1.2 -10 2Z"
        fill={hair}
      />
      <path
        d="M-10.5 -4 l-4 -3 v6z M-10.5 -4 l4 -3 v6z M10.5 -4 l-4 -3 v6z M10.5 -4 l4 -3 v6z"
        fill="#f472b6"
      />
      <circle cx="-10.5" cy="-4" r="1.3" fill="#db2777" />
      <circle cx="10.5" cy="-4" r="1.3" fill="#db2777" />
    </g>
  );
}

// 헤더 로고: 아이가 점선 아치를 그리며 폴짝 뛰고, 내려앉은 자리에 발자국이 남는다
export default function Logo() {
  return (
    <span className="flex items-center gap-1 md:py-1.5">
      <svg viewBox="0 0 100 62" className="h-8 w-auto sm:h-10 md:h-14" aria-hidden="true">
        <path
          d="M4 56 Q18 34 32 52 Q48 20 66 30"
          fill="none"
          className="stroke-primary"
          strokeWidth="1.6"
          strokeDasharray="3 3.5"
          opacity="0.5"
        />
        <g className="fill-primary">
          <Foot x="0" y="50" width="6" height="10" opacity="0.4" />
          <Foot x="6.5" y="51.5" width="6" height="10" opacity="0.4" />
          <Foot x="26" y="45" width="7" height="11" opacity="0.8" />
          <Foot x="33.5" y="46.5" width="7" height="11" opacity="0.8" />
        </g>
        <Girl transform="translate(78 22) rotate(10) scale(0.95)" />
      </svg>
      <span className="font-logo text-2xl leading-none tracking-[0.08em] md:tracking-[0.25em] md:text-4xl text-gray-900">
        발자국
      </span>
    </span>
  );
}
