// 서비스 워커 원본입니다(앱이 직접 불러오지 않습니다).
// 빌드할 때 vite.config.js의 플러그인이 아래 VERSION과 PRECACHE 자리를 채워 dist/sw.js로 내보냅니다.
// 역할: 한 번 접속한 뒤에는 인터넷 없이도 앱 화면이 열리도록 앱 파일을 저장해 둡니다.

const VERSION = '__VERSION__';
const SHELL = `bookandpen-shell-${VERSION}`;
const PRECACHE = __PRECACHE__; // 이 버전의 앱 파일(상대 경로)

// 외부 주소(OCR 엔진·언어 데이터·글꼴)는 처음 받을 때 이 저장소에 함께 저장합니다.
// 앱 버전이 바뀌어도 지우지 않습니다(엔진·언어 데이터는 주소에 버전이 들어 있어 바뀌지 않는 파일입니다).
const EXT = 'bookandpen-ext-v1';
const EXT_HOSTS = ['cdn.jsdelivr.net', 'fonts.googleapis.com', 'fonts.gstatic.com'];

const scopeUrl = (path) => new URL(path, self.registration.scope).href;

// 설치: 이 버전의 앱 파일을 모두 저장합니다. 바로 교체하지 않고(skipWaiting 없음)
// 화면의 "새로고침" 안내를 누를 때 교체해서, 쓰던 화면이 갑자기 바뀌지 않게 합니다.
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL).then((cache) => cache.addAll(PRECACHE.map(scopeUrl)))
  );
});

// 활성화: 지난 버전의 앱 파일 저장소를 지웁니다.
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((k) => k.startsWith('bookandpen-shell-') && k !== SHELL).map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

// 화면에서 "새로고침"을 누르면 기다리던 새 버전으로 교체합니다.
self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});

// 같은 주소의 파일은 저장해 둔 것을 먼저 쓰고(버전이 섞이지 않게), 없으면 인터넷에서 받습니다.
// 화면 이동(주소창 열기·새로고침)은 저장해 둔 첫 화면(index.html)으로 응답합니다.
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) {
    // 허용한 외부 주소(OCR 엔진·언어 데이터·글꼴)만 저장해 두고, 그 밖의 주소는 건드리지 않습니다.
    if (EXT_HOSTS.includes(url.hostname)) event.respondWith(externalFirst(event, req, url));
    return;
  }

  if (req.mode === 'navigate') {
    event.respondWith(
      caches.open(SHELL).then((cache) =>
        cache.match(scopeUrl('index.html'), { ignoreVary: true }).then((hit) => hit || fetch(req))
      )
    );
    return;
  }

  event.respondWith(
    caches.open(SHELL).then((cache) =>
      // ignoreVary: 서버가 Vary: Origin을 붙이면 같은 파일도 다른 응답으로 취급해 저장해 둔 것을 못 찾기 때문입니다.
      cache.match(req, { ignoreSearch: true, ignoreVary: true }).then((hit) => hit || fetch(req))
    )
  );
});

// 외부 파일: 저장해 둔 것이 있으면 그것을 쓰고, 없으면 인터넷에서 받아 저장합니다.
// 글꼴 CSS는 내용이 바뀔 수 있어, 저장해 둔 것을 먼저 쓰되 뒤에서 조용히 새로 받아 둡니다.
async function externalFirst(event, req, url) {
  const cache = await caches.open(EXT);
  const hit = await cache.match(req, { ignoreVary: true });
  if (hit) {
    if (url.hostname === 'fonts.googleapis.com') event.waitUntil(saveExternal(cache, req).catch(() => {}));
    return hit;
  }
  return saveExternal(cache, req); // 인터넷이 없으면 여기서 실패하며, 저장해 둔 것이 없으면 이전과 같습니다.
}

// 받아서 저장하고 그 응답을 돌려줍니다. 정상 응답(200)과 불투명 응답(<link>·importScripts로 받은 외부 파일)만 저장합니다.
async function saveExternal(cache, req) {
  const res = await fetch(req);
  if (res.status === 200 || res.type === 'opaque') {
    try {
      await cache.put(req, res.clone());
    } catch {
      /* 저장 공간이 부족하면 저장만 건너뜁니다(앱은 그대로 동작). */
    }
  }
  return res;
}
