/* 앱 파일은 인터넷이 되면 새것, 안 되면 저장본. 교재(u/)는 기기에 넣어 둔 것에서만 꺼낸다.
   앱을 고치면 SHELL 숫자를 올린다. 다른 캐시는 지우지 않는다(교재와 인사 앱 것이 있다). */
const SHELL='cpla1-shell-v10',CONTENT='cpla1-content-v1',FILES=['./','index.html','app.js','js/core.js','js/jszip.min.js','manifest.webmanifest','icon-b192.png','icon-b512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(SHELL).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url),sc=new URL(self.registration.scope);if(u.origin!==location.origin||e.request.method!=='GET')return;const rel=u.pathname.slice(sc.pathname.length);
 if(rel.startsWith('u/'))return e.respondWith(caches.open(CONTENT).then(c=>c.match(u.origin+u.pathname)).then(r=>r||new Response('',{status:404})));
 if(rel.startsWith('old/'))return;
 e.respondWith(fetch(u.href,{cache:'no-cache'}).then(r=>{if(r.ok){const c=r.clone();e.waitUntil(caches.open(SHELL).then(k=>k.put(u.origin+u.pathname,c)))}return r}).catch(()=>caches.open(SHELL).then(c=>c.match(u.origin+u.pathname)).then(r=>r||caches.open(SHELL).then(c=>c.match(sc.href+'index.html')))))});
