import { useEffect, useState } from 'react';

// 화면마다 반복되는 "불러오기 → 로딩·오류·결과" 상태. deps가 바뀌거나 reload()하면 다시 부른다
export function useApi(load, deps) {
  const [count, setCount] = useState(0);
  const key = JSON.stringify([...deps, count]);
  const [state, setState] = useState({ key: null, data: null, error: null });

  useEffect(() => {
    let alive = true;
    load().then(
      (data) => alive && setState({ key, data, error: null }),
      (error) => alive && setState({ key, data: null, error }),
    );
    return () => {
      alive = false;
    };
    // load는 매번 새 함수라 key(deps 묶음)로만 다시 부른다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const done = state.key === key;
  return {
    loading: !done,
    data: done ? state.data : null,
    error: done ? state.error : null,
    reload: () => setCount((n) => n + 1),
  };
}
