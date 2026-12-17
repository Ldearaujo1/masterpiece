/* Offline support: keeps the app, paintings and fonts on the phone after the first visit. */
const V='mm-v1';
const CORE=['./','index.html','engine.js','manifest.webmanifest','icons/icon-180.png','icons/icon-192.png',
  ...[1,2,3,4,5,6,7,8,9].flatMap(n=>[`data/c${n}.json`,`pics/c${n}.jpg`])];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request; if(r.method!=='GET')return;
  const u=new URL(r.url), font=/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if(u.origin!==location.origin&&!font)return;
  // app page and code: use the newest copy when online, the saved copy when offline
  if(u.origin===location.origin&&(r.mode==='navigate'||/\.(js|html|webmanifest)$/.test(u.pathname))){
    e.respondWith(fetch(r).then(res=>{const cp=res.clone();caches.open(V).then(c=>c.put(r,cp));return res}).catch(()=>caches.match(r,{ignoreSearch:true}).then(m=>m||caches.match('index.html'))));return}
  // pictures, painting data and fonts: saved copy first
  e.respondWith(caches.match(r).then(m=>m||fetch(r).then(res=>{if(res.ok||res.type==='opaque'){const cp=res.clone();caches.open(V).then(c=>c.put(r,cp))}return res})));
});
