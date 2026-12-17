/* SMART EXAM MASTER — Service Worker: ilovaning barcha fayllarini keshlaydi va
 * internetsiz ishlashni ta’minlaydi. Faqat HTTPS yoki localhost orqali ishlaydi. */
const CACHE = 'sem-v1.0.0';
const ASSETS = [
  './', './index.html', './manifest.json',
  './assets/css/main.css', './assets/css/dashboard.css', './assets/css/quiz.css', './assets/css/written.css', './assets/css/responsive.css',
  './assets/js/util.js', './assets/js/text-normalizer.js', './assets/js/similarity-engine.js', './assets/js/keyword-analyzer.js',
  './assets/js/written-engine.js', './assets/js/quiz-engine.js', './assets/js/database.js', './assets/js/importer.js',
  './assets/js/statistics.js', './assets/js/review-engine.js', './assets/js/backup.js', './assets/js/ui.js', './assets/js/charts.js',
  './assets/js/app.js', './assets/js/views/dashboard.js', './assets/js/views/test.js', './assets/js/views/results.js',
  './assets/js/views/review-stats.js', './assets/js/views/manage.js',
  './assets/data/default-questions.js', './assets/vendor/xlsx.full.min.js',
  './assets/icons/icon-192.png', './assets/icons/icon-512.png', './assets/icons/icon-maskable-512.png',
  './assets/icons/apple-touch-icon.png', './assets/icons/favicon-32.png', './assets/icons/favicon-64.png',
  './samples/sample-questions.json', './samples/sample-questions.xlsx', './samples/sample-questions.csv',
  './samples/template-questions.xlsx', './samples/template-questions.json',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('sem-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// Cache-first: ilova to‘liq oflayn ishlaydi. Tarmoqdan olingan yangi fayllar keshga qo‘shiladi.
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then((hit) => {
      if (hit) return hit;
      return fetch(req).then((res) => {
        if (res && res.ok && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      }).catch(() => (req.mode === 'navigate' ? caches.match('./index.html') : Response.error()));
    }),
  );
});
