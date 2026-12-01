import { useEffect, useState } from 'react';
import { UPDATE_EVENT, applyUpdate, hasUpdate } from '../lib/swUpdate.js';

// 새 버전이 준비되면 책장 화면 위에 알립니다. "새로고침"을 눌러야 바뀌어서 쓰던 화면이 갑자기 사라지지 않습니다.
export default function UpdateBanner() {
  const [show, setShow] = useState(hasUpdate);
  useEffect(() => {
    const on = () => setShow(true);
    window.addEventListener(UPDATE_EVENT, on);
    return () => window.removeEventListener(UPDATE_EVENT, on);
  }, []);
  if (!show) return null;
  return (
    // 흰 바탕·회색 글씨는 테마(라이트·다크·세피아)에 맞춰 바뀌는 색이라, 다른 화면의 카드와 같은 모양입니다.
    <div className="flex items-center gap-2 border-b border-stone-200 bg-white px-4 py-2 text-sm text-stone-700">
      <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-accent" />
      <span className="flex-1">새 버전이 있어요.</span>
      <button onClick={applyUpdate} className="font-semibold text-accent underline">
        새로고침
      </button>
      <button onClick={() => setShow(false)} aria-label="안내 닫기" className="px-1 text-stone-400">
        ✕
      </button>
    </div>
  );
}
