const CACHE = 'hesabyar-v7.6-migration-2026-12-01';
const ASSETS = ['./', './index.html', './qabile-design-system.css', './motion-studio-v43.js', './atelier-noir-v44.js', './wealth-core.js', './finance-safety.js', './app.js', './app.js?v=76', './migration-notice.js?v=76', './migration-notice.css?v=76', './bank-bridge.js', './bank-connection.js', './bank-managed.js', './bank-service.json', './i18n.js', './icon.svg', './icon-192.png', './icon-512.png', './icon-180.png', './manifest.webmanifest', './version.json', ...['studio','night','sage','obsidian','platinum','royal','rose','emerald','sand','velvet','violet','aurora'].flatMap(t => [`./themes/${t}.svg`,`./themes/${t}.webmanifest`,`./themes/${t}-180.png`,`./themes/${t}-192.png`,`./themes/${t}-512.png`])];
self.addEventListener('install', event => event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ASSETS)).then(() => self.skipWaiting())));
self.addEventListener('activate', event => event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('hesabyar-') && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim())));
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return;
  if (new URL(event.request.url).pathname.endsWith('/version.json')) {event.respondWith(fetch(event.request,{cache:'no-store'}));return;}
  event.respondWith(fetch(event.request,{cache:'no-cache'}).then(response => {
    if (response.ok) { const copy = response.clone(); caches.open(CACHE).then(cache => cache.put(event.request, copy)); }
    return response;
  }).catch(() => caches.match(event.request)));
});

self.addEventListener('message', event => {if(event.data?.type==='SKIP_WAITING')self.skipWaiting();});
