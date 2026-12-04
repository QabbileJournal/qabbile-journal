const CACHE='qabbile-journal-candles-v6-2026-12-04-r1';
const ASSETS=['./','./index.html','./app.js','./app.css','./maximal-terminal.css','./weekly-studio.css','./trust-layer.css','./data-health.css','./broker-import.js','./broker-import.css','./edge-studio.css','./edge-engine.js','./draft-guard.js','./cloud-config.js','./cloud-core.js','./cloud-sync.js','./cloud-sync.css','./risk-lot.js','./risk-market.js','./risk-lot.css','./market-watch.js','./market-chart.js','./market-watch.css','./vault-themes.css','./market-tv.html','./icon.svg','./icon-192.png','./icon-512.png','./manifest.webmanifest'];
const ALLOWED=new Set(ASSETS.map(asset=>new URL(asset,self.registration.scope).href));
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('qabbile-journal-')&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
 const req=event.request;
 if(req.method!=='GET'||new URL(req.url).origin!==self.location.origin)return;
 const url=new URL(req.url);
 // Query variants are deliberately not cached; the cache has a fixed, bounded key set.
 if(url.search||!ALLOWED.has(url.href))return;
 event.respondWith((async()=>{
  try{const response=await fetch(req);if(response.ok){const cache=await caches.open(CACHE);await cache.put(req,response.clone())}return response}
  catch(err){const cached=await caches.match(req);if(cached)return cached;if(req.mode==='navigate'){const fallback=await caches.match('./index.html');if(fallback)return fallback}throw err}
 })());
});
