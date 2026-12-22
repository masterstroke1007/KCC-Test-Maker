// KCC Teacher Pro — offline support. VERSION changes with every update (set by the build).
// App files: network first (3.5 s), then the saved copy — so updates arrive, but a slow or missing network never blocks the app.
// Libraries from CDNs and fonts: saved copy first (their addresses include a version, so they never change), kept across app updates.
// Cloud (Firestore, login, AI) is never touched: those must always talk to the internet.
const VERSION = 'test-maker-v77', LIBS = 'kcc-libs-v1';
const FILES = ["./", "./index.html", "./student.html", "./kcc.css", "./kcc-core.js", "./kcc-math.js", "./kcc-booklet.js", "./kcc-storage.js", "./kcc-nav.js", "./kcc-make.js", "./kcc-bank.js", "./kcc-setup.js", "./kcc-output.js", "./kcc-class.js", "./kcc-lock.js", "./kcc-backup.js", "./kcc-levels.js", "./kcc-portal.js", "./kcc-tools.js", "./kcc-scan.js", "./kcc-office.js", "./kcc-dash.js", "./kcc-profile.js", "./kcc-ux.js", "./kcc-menu.js", "./kcc-graph.js", "./kcc-start.js", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./icon-maskable-192.png", "./icon-maskable-512.png", "./frame-fee.png", "./frame-att.png", "./frame-rem.png", "./frame-abs.png"];
const LIB_HOSTS = ['www.gstatic.com', 'cdnjs.cloudflare.com', 'cdn.jsdelivr.net', 'fonts.googleapis.com', 'fonts.gstatic.com'];
self.addEventListener('install', e => {
  // each file on its own, so one missing file does not stop the whole offline copy
  e.waitUntil(caches.open(VERSION).then(c => Promise.all(FILES.map(f => c.add(new Request(f, {cache:'reload'})).catch(() => null)))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION && k !== LIBS).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
const timeout = (p, ms) => new Promise((ok, bad) => { const t = setTimeout(() => bad(new Error('slow')), ms); p.then(r => { clearTimeout(t); ok(r); }, e => { clearTimeout(t); bad(e); }); });
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin){
    if (url.searchParams.has('ping')) return;   // the app's own “am I online?” check
    e.respondWith((async () => {
      const net = fetch(req).then(res => { if (res && res.ok){ const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); } return res; });
      try { return await timeout(net, 3500); }
      catch(err){
        const hit = await caches.match(req, {ignoreSearch:true});
        if (hit) return hit;
        try { return await net; } catch(e2) {}
        if (req.mode === 'navigate') return (await caches.match(url.pathname.includes('student') ? './student.html' : './index.html')) || new Response('<h1>Offline</h1><p>Open the app once with internet so it can work offline.</p>', {headers:{'Content-Type':'text/html'}});
        return new Response('', {status:504, statusText:'offline'});
      }
    })());
    return;
  }
  if (LIB_HOSTS.includes(url.hostname)){
    e.respondWith(caches.open(LIBS).then(async c => {
      const hit = await c.match(req); if (hit) return hit;
      const res = await fetch(req); if (res && (res.ok || res.type === 'opaque')) c.put(req, res.clone()); return res;
    }));
  }
  // everything else (Firestore, Google login, Gemini AI, YouTube…) goes straight to the internet
});
self.addEventListener('message', e => { if (e.data === 'version') e.source && e.source.postMessage({version:VERSION}); });
