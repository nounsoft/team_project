import { BADGES } from '../FootprintMap.jsx';
import { PawIcon } from '../Logo.jsx';
import { row } from './ui.js';

// 발자국 배지 발급 기준(보기 전용). 회원 마이페이지가 내 앨범으로 화면에서 바로 계산한다(서버·DB에 저장하지 않음)
export default function BadgesTab() {
  return (
    <div className="space-y-3">
      <p className="text-sm text-gray-600">
        회원이 마이페이지를 열 때 자기 앨범 수·다녀온 시·도·별점으로 바로 계산해 보여 줍니다. 기준을
        바꾸려면 화면 코드(<code>FootprintMap.jsx</code>의 <code>BADGES</code>)를 고칩니다.
      </p>
      <ul className="space-y-2">
        {BADGES.map((b) => (
          <li key={b.name} className={row}>
            <PawIcon className="size-7 shrink-0 fill-accent" />
            <p className="min-w-0 flex-1 font-semibold">{b.name}</p>
            <p className="text-sm text-gray-600">받는 기준: {b.rule}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
