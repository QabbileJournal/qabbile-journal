/* QABBILE JOURNAL 4.0: network-first app shell; optional offline read */
const CACHE='qabbile-journal-v4-rebuilt-2026-12-03';
const FILES=['./','./index.html','./themes.css','./app.css','./app.js','./manifest.webmanifest','./icon.svg','./icon-192.png','./icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('qabbile-journal-v4-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==self.location.origin)return;e.respondWith(fetch(r).then(res=>{if(res.ok){const clone=res.clone();caches.open(CACHE).then(c=>c.put(r,clone)).catch(()=>{});}return res;}).catch(async()=>await caches.match(r)||((r.mode==='navigate')?await caches.match('./index.html'):Response.error())))});
