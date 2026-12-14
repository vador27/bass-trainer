const base = new URL('./', self.location.href);
const cachePrefix = 'angle-mort/' + base.pathname + '/';
const version = cachePrefix + '24';
const assets = [
  './js/analog.js', './js/art.js', './assets/styles/analog.css',
  './assets/grain.svg', './assets/mark.svg', './assets/fonts/ibm-plex-mono-500.woff2',
  './assets/fonts/space-grotesk-500.woff2', './assets/fonts/space-grotesk-700.woff2', './assets/fonts/oswald-700.woff2',
  './index.html', './assets/styles/app.css', './js/app.js', './js/trainer.js',
  './js/practice.js', './js/music.js', './js/fretboard.js', './js/metronome.js', './js/shell.js',
  './js/flashcards.js', './js/rhythm.js', './js/notation-glyphs.js', './manifest.webmanifest',
  './js/volume.js', './js/audio.js', './js/timeline.js',
  './js/catalogue.js', './js/punk-study.js', './js/learning.js', './js/player.js', './js/theory.js', './js/rhythm-study.js',
  './js/ear-model.js', './js/ear.js',
  './js/project.js', './js/midi.js', './js/download.js',
  './js/tool-model.js', './js/tools.js', './js/finder.js', './js/tuner.js',
  './js/backup.js', './js/orientation.js', './js/preferences.js', './js/pwa.js',
  './assets/icons/icon-192.png', './assets/icons/icon-512.png', './assets/icons/apple-touch-icon.png',
];
const entries = assets.map(path => new URL(path, base).href);
const entrySet = new Set(entries);

self.addEventListener('message', event => {
  if (event.data === 'activate-update') event.waitUntil(self.skipWaiting());
});

self.addEventListener('install', event => {
  event.waitUntil(caches.open(version).then(cache => cache.addAll(
    entries.map(url => new Request(url, { cache: 'reload' })),
  )));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith(cachePrefix) && name !== version)
      .map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  const index = new URL('./index.html', base).href;
  const appNavigation = event.request.mode === 'navigate' && url.origin === base.origin
    && (url.pathname === base.pathname || url.pathname === new URL(index).pathname);
  if (!appNavigation && !entrySet.has(url.href)) return;
  event.respondWith((async () => {
    const cache = await caches.open(version);
    const saved = await cache.match(appNavigation ? index : url.href);
    return saved ?? fetch(event.request);
  })());
});
