// 서비스 워커 등록과 "새 버전이 있어요" 안내를 맡습니다. 배포 빌드에서만 동작합니다.
export const UPDATE_EVENT = 'bookandpen:update';

let waiting = null; // 설치를 마치고 교체를 기다리는 새 서비스 워커
let applying = false; // "새로고침"을 눌러 교체하는 중인지(처음 설치 때는 새로고침하지 않기 위해)

export const hasUpdate = () => waiting !== null;

function markWaiting(worker) {
  waiting = worker;
  window.dispatchEvent(new Event(UPDATE_EVENT));
}

// 새 버전으로 교체하고 화면을 다시 불러옵니다.
export function applyUpdate() {
  if (!waiting) return;
  applying = true;
  waiting.postMessage('SKIP_WAITING');
}

export function registerServiceWorker() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;

  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('./sw.js')
      .then((reg) => {
        // 이미 새 버전이 설치되어 기다리고 있으면 바로 안내합니다.
        if (reg.waiting && navigator.serviceWorker.controller) markWaiting(reg.waiting);

        reg.addEventListener('updatefound', () => {
          const next = reg.installing;
          if (!next) return;
          next.addEventListener('statechange', () => {
            // 처음 설치(이전 버전 없음)는 안내하지 않고, 업데이트일 때만 안내합니다.
            if (next.state === 'installed' && navigator.serviceWorker.controller) markWaiting(next);
          });
        });

        // 앱을 켜 둔 채 다시 돌아왔을 때도 새 버전이 있는지 확인합니다.
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') reg.update().catch(() => {});
        });
      })
      .catch(() => {
        /* 등록하지 못해도 앱은 그대로 동작합니다(오프라인 저장만 안 됩니다). */
      });
  });

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (applying) window.location.reload();
  });
}
