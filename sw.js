/* Roma a Piedi — service worker: precache the whole guide for offline use */
const CACHE = 'roma-a-piedi-v1';

const SITES = ['trevi', 'pantheon', 'vatican', 'sistine', 'colosseum'];
const AUDIO = [];
SITES.forEach(s => {
  AUDIO.push(`audio/${s}_emperors.mp3`);
  for (let i = 1; i <= 7; i++) AUDIO.push(`audio/${s}_gladiators_${i}.mp3`);
});

const ASSETS = [
  './', 'index.html', 'manifest.json',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-180.png',
  ...SITES.map(s => `images/${s}.jpg`),
  ...AUDIO,
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(hit =>
      hit || fetch(req).then(res => {
        // runtime-cache same-origin GETs so anything missed gets saved for next time
        if (res.ok && new URL(req.url).origin === self.location.origin) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(req, copy));
        }
        return res;
      }).catch(() => req.mode === 'navigate' ? caches.match('index.html') : Response.error())
    )
  );
});
