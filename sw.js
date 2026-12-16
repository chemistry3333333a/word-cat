// 오프라인 캐시 (cache-first). 파일이 바뀌면 CACHE 버전을 올린다.
const CACHE = 'eng-word-v1';
const FILES = [
  './', 'index.html', 'manifest.webmanifest', 'css/app.css',
  'icons/icon-192.png', 'icons/icon-512.png',
  'data/words-e5.json', 'data/words-e6.json', 'data/words-m1.json', 'data/words-m2.json',
  'js/main.js', 'js/app.js',
  'js/core/date.js', 'js/core/store.js', 'js/core/words.js', 'js/core/progress.js', 'js/core/goals.js',
  'js/core/rewards.js', 'js/core/games.js', 'js/core/choices.js',
  'js/ui/router.js', 'js/ui/dom.js', 'js/ui/tts.js', 'js/ui/sfx.js',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => hit || fetch(e.request)));
});
