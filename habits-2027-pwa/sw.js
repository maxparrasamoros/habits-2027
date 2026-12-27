// Canvia VERSION cada vegada que actualitzis qualsevol fitxer
const VERSION='habits2027-v1';
const FILES=["./", "./css/app.css", "./fonts/figtree-latin-400-normal.woff2", "./fonts/figtree-latin-600-normal.woff2", "./fonts/figtree-latin-800-normal.woff2", "./icons/apple-touch-icon.png", "./icons/icon-192.png", "./icons/icon-512.png", "./index.html", "./js/app.js", "./manifest.json", "./vendor/htm.umd.js", "./vendor/react-dom.production.min.js", "./vendor/react.production.min.js"];
self.addEventListener('install',e=>e.waitUntil(caches.open(VERSION).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('habits2027-')&&n!==VERSION).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
 e.respondWith(caches.open(VERSION).then(async c=>await c.match(r,{ignoreSearch:true})||fetch(r).catch(()=>r.mode==='navigate'?c.match('./index.html'):Response.error())))});
