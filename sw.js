/* QABBILE EDGE LAB v3.3 — versioned offline cache */
const CACHE='qabbile-edge-lab-3-4-journal-pro-1';
const STATIC=['./','./index.html','./icon.svg','./icon-192.png','./icon-512.png','./manifest.webmanifest','./journal-pro.css','./journal-pro.js','./vault-themes.css','./live-market.css','./live-market.js','./market-tv.html','./live-market.css','./vault-themes.css','./maximal-signature.css?v=3.3.0','./live-market.js','./market-tv.html'];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(STATIC)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('qabbile-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
 const req=event.request;if(req.method!=='GET'||new URL(req.url).origin!==self.location.origin)return;
 event.respondWith(fetch(req).then(async response=>{if(response.ok){const copy=response.clone();caches.open(CACHE).then(c=>c.put(req,copy)).catch(()=>{})}return response}).catch(async()=>{const hit=await caches.match(req);if(hit)return hit;if(req.mode==='navigate')return caches.match('./index.html');return Response.error()}));
});