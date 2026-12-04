/* 90+ 훈련일지 서비스 워커: 오프라인에서도 앱이 열리도록 앱 파일을 기기에 저장한다.
 * 기록 데이터는 IndexedDB 에 있고 서버로 보내지 않는다. 이 파일은 빌드 때 vite.config.ts 가 생성한다. */
const VERSION = '__VERSION__'
const CACHE = `ftl-app-${VERSION}`
const RUNTIME = 'ftl-runtime'
const PRECACHE = __PRECACHE__

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith('ftl-app-') && key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return
  const url = new URL(request.url)

  // 화면 이동: 네트워크 우선, 실패하면 저장된 앱 화면 (SPA)
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone()
          caches.open(CACHE).then((cache) => cache.put('/index.html', copy))
          return response
        })
        .catch(() => caches.match('/index.html', { ignoreSearch: true })),
    )
    return
  }

  // 같은 출처 파일: 캐시 우선
  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((response) => {
            if (response.ok) {
              const copy = response.clone()
              caches.open(RUNTIME).then((cache) => cache.put(request, copy))
            }
            return response
          }),
      ),
    )
    return
  }

  // 글꼴 CDN 등: 저장본을 먼저 쓰고 뒤에서 갱신
  if (url.hostname === 'cdn.jsdelivr.net') {
    event.respondWith(
      caches.open(RUNTIME).then((cache) =>
        cache.match(request).then((cached) => {
          const network = fetch(request)
            .then((response) => {
              if (response.ok || response.type === 'opaque') cache.put(request, response.clone())
              return response
            })
            .catch(() => cached || Response.error())
          return cached || network
        }),
      ),
    )
  }
})
