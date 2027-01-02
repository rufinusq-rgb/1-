/* 앱 파일은 이 판(SHELL)에 받아 둔 것에서 바로 꺼낸다. 고치면 SHELL 숫자를 꼭 올려야 새것이 나간다. 교재(u/)는 기기에 넣어 둔 것에서만 꺼낸다.
   앱을 고치면 SHELL 숫자를 올린다. 다른 캐시는 지우지 않는다(교재와 인사 앱 것이 있다). */
const SHELL='cpla1-shell-v48',CONTENT='cpla1-content-v1',FILES=['./','index.html','app.js','js/core.js','js/say.js','js/adj.js','js/nt.js','js/du.js','js/dq.js','js/minbeop.json','js/opus.min.js','js/jszip.min.js','manifest.webmanifest','icon-b192.png','icon-b512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(SHELL).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(K=>Promise.all(K.filter(k=>k.startsWith('cpla1-shell-')&&k!==SHELL).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url),sc=new URL(self.registration.scope);if(u.origin!==location.origin||e.request.method!=='GET')return;const rel=u.pathname.slice(sc.pathname.length);
 if(rel.startsWith('u/'))return e.respondWith(caches.open(CONTENT).then(c=>c.match(u.origin+u.pathname)).then(r=>r||new Response('',{status:404})));
 if(rel.startsWith('old/'))return;
 e.respondWith(caches.open(SHELL).then(c=>c.match(u.origin+u.pathname).then(r=>r||fetch(e.request).catch(()=>c.match(sc.href+'index.html')))))});
