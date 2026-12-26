import { readdir, readFile, writeFile, copyFile } from "node:fs/promises";
import { createHash } from "node:crypto";
const base = process.env.GITHUB_PAGES === "true" ? "/myway-app/" : "/";
const files = (await readdir("dist", { recursive: true })).filter((f) =>
  /\.(html|js|css|woff2?|png|svg|webmanifest)$/.test(f),
);
const hash = createHash("sha256");
for (const file of files) hash.update(await readFile(`dist/${file}`));
const version = hash.digest("hex").slice(0, 16);
await copyFile("dist/index.html", "dist/404.html");
await writeFile("dist/.nojekyll", "");
await writeFile(
  "dist/sw.js",
  `
const CACHE = 'myway-shell-${version}';
const BASE = ${JSON.stringify(base)};
const FILES = ${JSON.stringify(files.map((f) => base + f))};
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
`,
);
console.log(`PWA shell ${version}: ${files.length} static files`);
