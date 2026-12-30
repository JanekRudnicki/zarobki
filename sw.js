// Tryb offline. Po każdej zmianie plików aplikacji podnieś numer wersji.
const W = 'zarobki-14';
const PLIKI = ['./','index.html','style.css','engine.js','xlsx.js','app.js','manifest.webmanifest','ikona-zmiana-1024.png','ikona-zmiana-192.png','ikona-zmiana-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(W).then(c => c.addAll(PLIKI.map(p => new Request(p, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('zarobki-') && x !== W).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(W).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
