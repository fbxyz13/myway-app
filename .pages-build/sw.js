
const CACHE = 'myway-shell-63754651697fda5d';
const BASE = "/myway-app/";
const FILES = ["/myway-app/community-guidelines.html","/myway-app/favicon.png","/myway-app/index.html","/myway-app/manifest.webmanifest","/myway-app/privacy-policy.html","/myway-app/icons/apple-touch-icon.png","/myway-app/icons/icon-192.png","/myway-app/icons/icon-512.png","/myway-app/icons/maskable-512.png","/myway-app/assets/index-Cgz_nEtd.css","/myway-app/assets/index-EVX7GIuZ.js","/myway-app/assets/manrope-latin-400-normal-gIwixObB.woff2","/myway-app/assets/manrope-latin-600-normal-CbbrQ8B-.woff2","/myway-app/assets/manrope-latin-700-normal-CXpbGuH5.woff2","/myway-app/assets/manrope-latin-800-normal-BG5vZigc.woff2","/myway-app/assets/react-DHz4kLit.js","/myway-app/assets/supabase-B06Vc3z3.js","/myway-app/assets/web-0UBfJhIo.js"];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES)));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('myway-shell-') && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin || !url.pathname.startsWith(BASE)) return;
  if (event.request.mode === 'navigate') {
    // Never store auth callbacks or user responses; only the build's static shell.
    event.respondWith(fetch(event.request).catch(() => caches.match(BASE + 'index.html')));
  } else if (!url.search && FILES.includes(url.pathname)) {
    event.respondWith(caches.match(event.request, { ignoreVary: true }).then(cached => cached || fetch(event.request)));
  }
});
