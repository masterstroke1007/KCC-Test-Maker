// Keeps the app working offline. Bump VERSION when you upload new files.
const VERSION = 'test-maker-v39';
const FILES = ['./', './index.html', './kcc.css', './kcc-core.js', './kcc-math.js', './kcc-booklet.js', './kcc-storage.js', './kcc-nav.js', './kcc-make.js', './kcc-bank.js', './kcc-setup.js', './kcc-output.js', './kcc-class.js', './kcc-lock.js', './kcc-backup.js', './kcc-portal.js', './kcc-tools.js', './kcc-office.js', './kcc-start.js', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-192.png', './icon-maskable-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  // network first so updates arrive; fall back to the saved copy when offline
  e.respondWith(fetch(e.request).then(res => { const copy = res.clone(); caches.open(VERSION).then(c => c.put(e.request, copy)); return res; }).catch(() => caches.match(e.request, {ignoreSearch:true}).then(r => r || caches.match('./index.html'))));
});
