// Network first; the saved copy is used only when there is no internet.
const CACHE='nagarik-v1';
const CORE=['./','index.html','emergency.html','prefs.js','extras.js','theme.css','config.js','manifest.webmanifest','icon-192.png'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE)))});
self.addEventListener('activate',e=>e.waitUntil(clients.claim()));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||(u.origin!==location.origin&&u.hostname!=='cdn.jsdelivr.net'))return;
  e.respondWith(fetch(e.request).then(r=>{
    if(r.status===200){const copy=r.clone();e.waitUntil(caches.open(CACHE).then(c=>c.put(e.request,copy)))}
    return r;
  }).catch(async()=>(await caches.match(e.request,{ignoreSearch:true}))||Response.error()));
});
