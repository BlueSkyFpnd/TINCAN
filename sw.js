/* TINCAN v48.0.0 service worker */
const CACHE = 'tincan-v48.0.0';
const CORE = ['./index.html','./index.v48.0.0.html','./vendor/three.min.js','./manifest.json','./icons/icon-192.png','./icons/icon-512.png'];
self.addEventListener('install',(e)=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',(e)=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',(e)=>{const q=e.request;if(q.method!=='GET')return;let u;try{u=new URL(q.url);}catch(_){return;}if(u.origin!==location.origin)return;if(q.mode==='navigate'){e.respondWith(fetch(q).then(r=>{const c=r.clone();caches.open(CACHE).then(k=>k.put(q,c));return r;}).catch(()=>caches.match(q).then(h=>h||caches.match('./index.v48.0.0.html'))));return;}e.respondWith(caches.match(q).then(h=>{const n=fetch(q).then(r=>{if(r&&r.ok){const c=r.clone();caches.open(CACHE).then(k=>k.put(q,c));}return r;}).catch(()=>h);return h||n;}));});
