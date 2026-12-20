// 오프라인 캐시 (cache-first). CACHE 이름은 파일 내용 해시 — 파일을 고친 뒤 npm run sw-version
const CACHE = 'eng-word-ac71c6a64f';
const FILES = [
  './',
  'css/app.css',
  'css/map.css',
  'css/avatar.css',
  'css/learn-spell.css',
  'css/quiz.css',
  'css/speed.css',
  'data/words-e5.json',
  'data/words-e6.json',
  'data/words-m1.json',
  'data/words-m2.json',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'index.html',
  'js/app.js',
  'js/core/avatar.js',
  'js/core/choices.js',
  'js/core/date.js',
  'js/core/games.js',
  'js/core/map.js',
  'js/core/map-stops.js',
  'js/core/map-topics.js',
  'js/core/goals.js',
  'js/core/progress.js',
  'js/core/rewards.js',
  'js/core/stats.js',
  'js/core/store.js',
  'js/core/words.js',
  'js/games/boss.js',
  'js/games/index.js',
  'js/games/kit.js',
  'js/games/build-core.js',
  'js/games/build-easy.js',
  'js/games/build-hard.js',
  'js/games/learn-flash.js',
  'js/games/listen-build.js',
  'js/games/listen-sentence.js',
  'js/games/listen-word.js',
  'js/games/learn-swipe.js',
  'js/games/quiz-blank.js',
  'js/games/quiz-meaning.js',
  'js/games/quiz-picture.js',
  'js/games/quiz-sort.js',
  'js/games/speed-fall.js',
  'js/games/speed-match.js',
  'js/games/speed-ox.js',
  'js/games/speed-swipe.js',
  'js/games/spell-dictation.js',
  'js/games/spell-search.js',
  'js/games/spell-tiles.js',
  'js/main.js',
  'js/ui/avatar-svg.js',
  'js/ui/dom.js',
  'js/ui/map-art.js',
  'js/ui/router.js',
  'js/ui/screens/admin/backup.js',
  'js/ui/screens/admin/common.js',
  'js/ui/screens/admin/goals.js',
  'js/ui/screens/admin/index.js',
  'js/ui/screens/admin/lists.js',
  'js/ui/screens/admin/pin.js',
  'js/ui/screens/admin/records.js',
  'js/ui/screens/avatar.js',
  'js/ui/screens/gamelist.js',
  'js/ui/screens/home.js',
  'js/ui/screens/map.js',
  'js/ui/screens/onboarding.js',
  'js/ui/screens/play.js',
  'js/ui/screens/result.js',
  'js/ui/sfx.js',
  'js/ui/tts.js',
  'manifest.webmanifest',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => hit || fetch(e.request)));
});
