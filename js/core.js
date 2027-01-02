/* 노무사 1차 회독: 기기 저장(IndexedDB), 교재 묶음(Cache Storage), 구글드라이브 백업.
   인사 앱과 주소(origin)가 같으므로 이름은 모두 cpla1 로 시작한다. 겹치면 기록이 섞인다. */
'use strict';
(function(){
const CFG={CLIENT_ID:'224428141720-v1r224ikgc9to43deh6hbo763gebn2gj.apps.googleusercontent.com',SCOPE:'https://www.googleapis.com/auth/drive.file',FOLDER:'노무사 1차 회독 앱',CACHE:'cpla1-content-v1',DB:'cpla1-hoedok',LATEST:'기록_최신.json'};
const BASE=new URL('./',location.href).href,ls={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v);return true}catch(e){return false}},del:k=>{try{localStorage.removeItem(k)}catch(e){}}};
/* ---- 기기 기록 ---- */
let _db;const idb=()=>_db=_db||new Promise((ok,no)=>{const r=indexedDB.open(CFG.DB,1);r.onupgradeneeded=()=>{for(const n of['docs','meta'])r.result.createObjectStore(n)};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const tx=(s,m,f)=>idb().then(d=>new Promise((ok,no)=>{const t=d.transaction(s,m),o=f(t.objectStore(s));t.oncomplete=()=>ok(o&&o.result);t.onerror=()=>no(t.error);t.onabort=()=>no(t.error)}));
const get=k=>tx('docs','readonly',s=>s.get(k)),put=(k,v)=>tx('docs','readwrite',s=>s.put(v,k)),
 /* 읽고 합쳐 쓰기를 한 번에 한다. 두 곳에서 같이 써도 한쪽이 지워지지 않는다 */
 upd=(k,v)=>idb().then(d=>new Promise((ok,no)=>{const t=d.transaction('docs','readwrite'),o=t.objectStore('docs'),r=o.get(k);let m;r.onsuccess=()=>{m=merge(r.result,v);o.put(m,k)};t.oncomplete=()=>ok(m);t.onerror=()=>no(t.error);t.onabort=()=>no(t.error)}));
/* 오래 걸리는 일은 잘게 나눠서 한다. 그 사이 누른 것이 먼저 된다 */
let bt=0;const breathe=()=>performance.now()-bt<8?0:new Promise(r=>setTimeout(()=>{bt=performance.now();r()},0));
/* 항목마다 더 나중 것을 남긴다. 어느 쪽 기록도 통째로 버리지 않는다 */
const good=o=>o&&o.v==1&&o.q&&typeof o.q=='object';
function merge(a,b){if(!good(a))return b;if(!good(b))return a;const n=(b.t||0)>(a.t||0)?b:a,o=n==a?b:a,q={...o.q},m={...(o.mine||{})};for(const k in n.q)if(!q[k]||(n.q[k][3]||0)>=(q[k][3]||0))q[k]=n.q[k];for(const k in n.mine||{})if(!m[k]||(n.mine[k].ts||0)>=(m[k].ts||0))m[k]=n.mine[k];return{...n,q,mine:m}}
const eq=(a,b)=>{if(a===b)return true;if(!a||!b||typeof a!='object'||typeof b!='object')return false;const A=Array.isArray(a);if(A!=Array.isArray(b))return false;if(A){if(a.length!=b.length)return false;for(let i=0;i<a.length;i++)if(!eq(a[i],b[i]))return false;return true}let n=0;for(const k in a)if(a[k]!==undefined){n++;if(!eq(a[k],b[k]))return false}for(const k in b)if(b[k]!==undefined)n--;return!n};
const same=(a,b)=>good(a)&&good(b)&&eq({...a,t:0},{...b,t:0});
const ids=()=>{const r=[];try{for(let i=0;i<localStorage.length;i++){const m=localStorage.key(i).match(/^cpla1:([a-z]\d+-[a-z]+\d+)$/);if(m)r.push(m[1])}}catch(e){}return r};
/* 브라우저의 작은 저장칸(localStorage)이 꽉 차면 다른 단원 기록은 큰 저장칸(IndexedDB)에만 두고 PX로 읽는다 */
const PX={},big=()=>ls.set('cpla1:big','1')||(ls.del('cpladu'),ls.set('cpla1:big','1'));
const lput=(id,t)=>{if(ls.set('cpla1:'+id,t)){delete PX[id];return true}ls.del('cpla1:'+id);PX[id]=t;big();return false};
const room=async cur=>{let n=0;for(const id of ids()){if(id==cur)continue;const t=ls.get('cpla1:'+id);let v=null;try{v=JSON.parse(t)}catch(e){}if(!good(v))continue;const m=await upd('progress/'+id,v);if(ls.get('cpla1:'+id)!==t)continue;PX[id]=JSON.stringify(m);ls.del('cpla1:'+id);n+=t.length;if(n>4e5)break}big();return n};
const preload=async()=>{if(!ls.get('cpla1:big'))return;const K=await tx('docs','readonly',s=>s.getAllKeys());for(const k of K)if(k.startsWith('progress/')&&ls.get('cpla1:'+k.slice(9))==null){const v=await get(k);if(good(v))PX[k.slice(9)]=JSON.stringify(v)}};
async function localAll(){const u={},keys=await tx('docs','readonly',s=>s.getAllKeys());for(const id of new Set([...ids(),...keys.filter(k=>k.startsWith('progress/')).map(k=>k.slice(9))])){let a=null;const d=await get('progress/'+id);try{a=JSON.parse(ls.get('cpla1:'+id))}catch(e){}const m=merge(d,a);if(good(m))u[id]=m;await breathe()}return u}
const subs={};
/* 받은 기록을 기기에 합친다. 쓰기 바로 앞에서 기기 기록을 다시 읽어, 그 사이 푼 것도 남긴다 */
async function absorb(units){let n=0;for(const id in units){await breathe();if(!good(units[id]))continue;const k='progress/'+id,rd=()=>{try{return JSON.parse(ls.get('cpla1:'+id))}catch(e){return null}};const c=merge(await get(k),rd()),m=merge(c,units[id]);if(same(m,c))continue;n++;const d=await upd(k,{...m,t:Date.now()}),v=merge(d,rd());lput(id,JSON.stringify(v));(subs[id]||[]).forEach(f=>f(snap(v)))}return n}
/* ---- 교재 묶음: zip 안의 u/<단원>/… ---- */
/* 단원 이름에서 「2차 THEME 09」「1차만」을 떼고, 2차 번호는 th로 따로 둔다 */
const neat=u=>{const m=u.title.match(/^2차 (THEME [\d~·]+) (.+)$/);return m?{...u,title:m[2],th:m[1]}:{...u,title:u.title.replace(/^1차만 /,'')}};
const zipLib=()=>window.JSZip?Promise.resolve():new Promise((ok,no)=>{const e=document.createElement('script');e.src='js/jszip.min.js';e.onload=ok;e.onerror=()=>no(new Error('압축 도구를 불러오지 못했습니다'));document.body.append(e)});
/* zip 읽기: 파일을 통째로 메모리에 올리지 않고 필요한 조각만 꺼낸다(큰 묶음을 폰에서 넣을 때 멈추지 않게). 압축 안 된 것은 조각 그대로 저장한다 */
const ZE='zip 파일이 깨졌거나 끝까지 받아지지 않았습니다. 다시 받아 주세요';
async function unz(f){const dv=async(a,b)=>new DataView(await f.slice(a,b).arrayBuffer()),n=f.size,a=Math.max(0,n-65557),t=await dv(a,n);let e=t.byteLength-22;while(e>=0&&t.getUint32(e,true)!=0x06054b50)e--;if(e<0)throw new Error(ZE);
 const c=await dv(t.getUint32(e+16,true),t.getUint32(e+16,true)+t.getUint32(e+12,true)),D=new TextDecoder,o={};let p=0;
 for(let k=t.getUint16(e+10,true);k--;){if(c.getUint32(p,true)!=0x02014b50)throw new Error(ZE);const m=c.getUint16(p+10,true),sz=c.getUint32(p+20,true),L=c.getUint16(p+28,true),off=c.getUint32(p+42,true),nm=D.decode(new Uint8Array(c.buffer,c.byteOffset+p+46,L));p+=46+L+c.getUint16(p+30,true)+c.getUint16(p+32,true);if(nm.endsWith('/'))continue;
  o[nm]=async()=>{const h=await dv(off,off+30);if(h.byteLength<30||h.getUint32(0,true)!=0x04034b50)throw new Error(ZE);const s=off+30+h.getUint16(26,true)+h.getUint16(28,true),b=f.slice(s,s+sz);if(b.size!=sz)throw new Error(ZE);if(!m)return b;if(m!=8)throw new Error(ZE);return new Response(b.stream().pipeThrough(new DecompressionStream('deflate-raw'))).blob()}}
 return o}
const Books={
 /* 교재 목록은 기기에 적어 두고, 교재를 넣거나 맞출 때만 다시 훑는다(파일이 3천 개가 넘어 매번 훑으면 느리다) */
 async list(all){if(!all)try{const L=JSON.parse(ls.get('cpla1:units'));if(L?.length)return L.map(neat)}catch(e){}const R=await Books.scan();ls.set('cpla1:units',JSON.stringify(R));return R.map(neat)},
 async scan(){const c=await caches.open(CFG.CACHE),o=[];for(const r of await c.keys()){if(!r.url.startsWith(BASE)||!/\/u\/[^/]+\/meta\.json$/.test(r.url))continue;try{o.push(await(await c.match(r)).json())}catch(e){}}return o.sort((a,b)=>(a.ord||0)-(b.ord||0))},
 async add(blob,prog){const S0=ls.get('cpla1:snd'),U0=ls.get('cpla1:units');ls.del('cpla1:units');const z=await unz(blob),F=Object.keys(z).filter(n=>/^(u\/[a-z0-9-]+\/[A-Za-z0-9_./-]+|s\/[a-z0-9-]+\.(json|bin))$/.test(n)&&!n.includes('..')),M=F.filter(n=>/meta\.json$|^s\/.+\.json$/.test(n));if(!M.length)throw new Error('교재 묶음 파일이 아닙니다. 「교재_」나 「소리_」로 시작하는 zip 파일을 골라 주세요');
  const c=await caches.open(CFG.CACHE),T={js:'text/javascript; charset=utf-8',json:'application/json',jpg:'image/jpeg',png:'image/png',webp:'image/webp'};let i=0;
  for(const n of[...F.filter(n=>!M.includes(n)),...M]){await c.put(BASE+n,new Response(await(await z[n]()).arrayBuffer(),{headers:{'Content-Type':T[n.split('.').pop()]||'application/octet-stream'}}));if(prog&&(++i%5==0||i==F.length))prog(i,F.length)}
  if(z['backup.json']){const b=JSON.parse(await(await z['backup.json']()).text());if(b.app=='cpla1')await absorb(b.units||{})}
  const SM=M.filter(n=>n[0]=='s');if(SM.length){const o=S0?JSON.parse(S0):await Books.snd(1);for(const n of SM)o[n.slice(2,-5)]=JSON.parse(await(await z[n]()).text()).v;ls.set('cpla1:snd',JSON.stringify(o))}
  /* 넣은 단원만 목록에 고쳐 적는다. 중간에 끊기면 목록이 없으니 다음에 전부 훑는다 */
  try{const L=JSON.parse(U0);if(L?.length){for(const n of M)if(n[0]=='u'){const m=JSON.parse(await(await z[n]()).text()),i=L.findIndex(u=>u.id==m.id);i<0?L.push(m):L[i]=m}ls.set('cpla1:units',JSON.stringify(L.sort((a,b)=>(a.ord||0)-(b.ord||0))))}}catch(e){}
  try{await navigator.storage?.persist?.()}catch(e){}return{u:M.length-SM.length,s:SM.length}},
 /* AI 목소리 묶음: s/<단원>.json(문단 자리) + s/<단원>.bin(소리). 있는 것 목록은 cpla1:snd */
 async snd(all){if(!all)try{const o=JSON.parse(ls.get('cpla1:snd'));if(o)return o}catch(e){}const c=await caches.open(CFG.CACHE),o={};for(const r of await c.keys()){const m=r.url.startsWith(BASE)&&r.url.slice(BASE.length).match(/^s\/([a-z0-9-]+)\.json$/);if(m)try{o[m[1]]=(await(await c.match(r)).json()).v}catch(e){}}ls.set('cpla1:snd',JSON.stringify(o));return o},
 async sound(id){const c=await caches.open(CFG.CACHE),j=await c.match(BASE+'s/'+id+'.json'),b=await c.match(BASE+'s/'+id+'.bin');return j&&b?{a:(await j.json()).a,b:await b.blob()}:null},
 async sndZip(id){await zipLib();const c=await caches.open(CFG.CACHE),z=new JSZip();for(const x of['bin','json']){const r=await c.match(`${BASE}s/${id}.${x}`);if(!r)throw new Error('소리 파일이 없습니다');z.file(`s/${id}.${x}`,await r.arrayBuffer())}return z.generateAsync({type:'blob',compression:'STORE'})},
 async zip(id){await zipLib();const c=await caches.open(CFG.CACHE),z=new JSZip();for(const r of await c.keys())if(r.url.startsWith(BASE+'u/'+id+'/'))z.file(r.url.slice(BASE.length),await(await c.match(r)).arrayBuffer());return z.generateAsync({type:'blob',compression:'STORE'})}};
/* ---- 구글드라이브: 이 앱이 만든 파일만 다룬다 ---- */
const err=(m,c)=>Object.assign(new Error(m),{code:c});let TC,TW;
const gis=()=>window.google?.accounts?.oauth2?Promise.resolve():new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://accounts.google.com/gsi/client';s.onload=ok;s.onerror=()=>{s.remove();no(err('구글 로그인을 불러오지 못했습니다. 인터넷을 확인해 주세요'))};document.head.append(s)});
const Drive={
 tok(){try{const t=JSON.parse(ls.get('cpla1:gt'));if(t&&t.exp>Date.now()+60000)return t.tok}catch(e){}return null},
 used:()=>!!ls.get('cpla1:gu'),
 async connect(){await gis();await new Promise((ok,no)=>{TW={ok,no};TC=TC||google.accounts.oauth2.initTokenClient({client_id:CFG.CLIENT_ID,scope:CFG.SCOPE,callback:r=>{if(r.error)return TW.no(err(r.error_description||r.error));ls.set('cpla1:gt',JSON.stringify({tok:r.access_token,exp:Date.now()+(r.expires_in||3600)*1e3}));ls.set('cpla1:gu','1');TW.ok()},error_callback:e=>TW.no(err(e?.type=='popup_closed'?'로그인 창이 닫혔습니다':e?.type=='popup_failed_to_open'?'로그인 창이 막혔습니다. 팝업을 허용해 주세요':'로그인하지 못했습니다'))});TC.requestAccessToken({prompt:Drive.used()?'':'consent'})})},
 async api(p,o={}){const t=Drive.tok();if(!t)throw err('드라이브 연결이 필요합니다','auth');const r=await fetch(p.startsWith('http')?p:'https://www.googleapis.com'+p,{...o,headers:{...o.headers,Authorization:'Bearer '+t}});if(r.status==401){ls.del('cpla1:gt');throw err('드라이브 연결이 끝났습니다','auth')}if(!r.ok)throw err('드라이브 오류 '+r.status,r.status);return r},
 async q(s){const o=[];let t='';do{const j=await(await Drive.api('/drive/v3/files?q='+encodeURIComponent(s+' and trashed=false')+'&fields=nextPageToken,files(id,name,size,modifiedTime)&orderBy=modifiedTime%20desc&pageSize=1000'+(t?'&pageToken='+encodeURIComponent(t):''))).json();o.push(...(j.files||[]));t=j.nextPageToken}while(t);return o},
 async dir(){if(Drive._d)return Drive._d;const f=await Drive.q(`name='${CFG.FOLDER}' and mimeType='application/vnd.google-apps.folder'`);return Drive._d=f[0]?.id||(await(await Drive.api('/drive/v3/files?fields=id',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:CFG.FOLDER,mimeType:'application/vnd.google-apps.folder'})})).json()).id},
 async files(){return Drive.q(`'${await Drive.dir()}' in parents`)},
 async save(name,blob,mime,old){const i=await Drive.api('/upload/drive/v3/files'+(old?'/'+old.id:'')+'?uploadType=resumable&fields=id,modifiedTime',{method:old?'PATCH':'POST',headers:{'Content-Type':'application/json; charset=UTF-8','X-Upload-Content-Type':mime},body:JSON.stringify(old?{}:{name,parents:[await Drive.dir()]})});const r=await fetch(i.headers.get('Location'),{method:'PUT',headers:{'Content-Type':mime},body:blob});if(!r.ok)throw err('드라이브에 올리지 못했습니다 '+r.status);return r.json().catch(()=>null)},
 read:async id=>Drive.api('/drive/v3/files/'+id+'?alt=media')};
/* 드라이브 최신본을 읽어 합친 다음 올린다. 못 읽으면 덮지 않는다 */
const GAP=180000;let busy=null,dirty=false,tm,last=0,bad='';const later=()=>{clearTimeout(tm);tm=setTimeout(sync,bad?30000:document.visibilityState=='hidden'?0:Math.max(4000,GAP-(Date.now()-last)))};
/* seen=마지막으로 맞춘 드라이브 파일. 그 뒤로 다른 기기가 안 고쳤으면 다시 받지 않는다. chg=그 뒤로 이 기기에서 바뀐 단원 */
let seen=null;const chg=new Set;
async function syncNow(){const F=await Drive.files(),f=F.find(x=>x.name==CFG.LATEST),hit=seen&&f&&f.id==seen.id&&f.modifiedTime&&f.modifiedTime==seen.modifiedTime,C=[...chg];if(hit&&!C.length)return;chg.clear();try{let R={};
 if(f&&!hit){const j=await(await Drive.read(f.id)).json();if(j.app!='cpla1'||!j.units)throw err('드라이브의 기록 파일을 읽을 수 없어 올리지 않았습니다');R=j.units;await absorb(R)}
 const L=await localAll();let need=!!hit;if(!need)for(const id in L){await breathe();if(!same(L[id],R[id])){need=true;break}}
 if(need){const d=new Date(),day=`기록_${d.getFullYear()}${String(d.getMonth()+1).padStart(2,'0')}${String(d.getDate()).padStart(2,'0')}.json`,B=[`{"app":"cpla1","v":1,"saved":"${d.toISOString()}","units":{`];let k=0;for(const id in L){B.push((k++?',':'')+JSON.stringify(id)+':'+JSON.stringify(L[id]));await breathe()}B.push('}}');const b=new Blob(B,{type:'application/json'}),r=await Drive.save(CFG.LATEST,b,'application/json',f);seen=r&&r.id&&r.modifiedTime?r:null;const o=F.find(x=>x.name==day);if(!o||!(Date.now()-(+ls.get('cpla1:dy')||0)<12e5)){await Drive.save(day,b,'application/json',o);ls.set('cpla1:dy',''+Date.now())}}else seen=f?{id:f.id,modifiedTime:f.modifiedTime}:null}catch(e){seen=null;C.forEach(id=>chg.add(id));throw e}}
function sync(){clearTimeout(tm);if(!Drive.tok()){paint();return Promise.resolve(false)}if(busy)return busy;dirty=false;busy=syncNow().then(()=>{last=Date.now();bad='';return true},e=>{dirty=true;bad=e.message;return false}).finally(()=>{busy=null;paint();if(dirty)later()});paint();return busy}
const status=()=>busy?['ing','저장 중']:!Drive.tok()?['loc',Drive.used()?'드라이브 다시 연결':'기기에 저장됨']:bad?['no','기기에만 저장']:dirty?['ok','기기에 저장됨']:['ok','저장됨'];
const paint=()=>{const e=document.querySelector('#sv2'),s=status();if(e){e.textContent=s[1];e.className='sv '+s[0]}const p=document.querySelector('#cpst');if(p)p.textContent=line()};
const line=()=>busy?'드라이브에 저장하는 중':!Drive.tok()?(Drive.used()?'기록은 기기에 저장되고 있습니다. 드라이브 연결이 끝났으니 다시 눌러 주세요.':'기록은 이 기기에만 저장됩니다. 연결하면 드라이브에도 저장됩니다.'):bad?'드라이브에 저장하지 못했습니다: '+bad:'드라이브에 저장됨'+(last?' '+new Date(last).toTimeString().slice(0,5):'');
addEventListener('online',()=>dirty&&sync());document.addEventListener('visibilitychange',()=>{if(document.visibilityState=='hidden'?dirty:Drive.tok())sync()});setInterval(paint,60000);
/* 교재 묶음을 드라이브와 맞춘다: 한쪽에만 있거나 더 새것이면 옮긴다. 지우지 않는다 */
const bookPlan=async()=>{const F=await Drive.files(),L=await Books.list(1),R={},S=await Books.snd(1),T={};for(const f of F){const k=f.name.match(/^소리_(.+)_v(\d+)\.zip$/);if(k&&f.size!=='0'&&!(T[k[1]]?.v>=+k[2]))T[k[1]]={v:+k[2],f};const m=f.name.match(/^교재_(.+)_v(\d+)\.zip$/);if(m&&f.size!=='0'&&!(R[m[1]]?.v>=+m[2]))R[m[1]]={v:+m[2],f}}
 return{L,R,T,su:Object.keys(S).filter(id=>!(T[id]?.v>=S[id])),sd:Object.keys(T).filter(id=>!(S[id]>=T[id].v)),up:L.filter(u=>!(R[u.id]?.v>=u.ver)),dn:Object.keys(R).filter(id=>{const u=L.find(u=>u.id==id);return!u||u.ver<R[id].v})}};
const again=async f=>{for(let k=0;;k++)try{return await f()}catch(e){if(k>2||e.code=='auth'||e.name=='QuotaExceededError')throw e;await new Promise(r=>setTimeout(r,1500*(k+1)))}};
async function syncBooks(say){let wl=null;const awake=async()=>{try{if(document.visibilityState=='visible')wl=await navigator.wakeLock?.request('screen')}catch(e){}};document.addEventListener('visibilitychange',awake);awake();let up=0,dn=0,A=0;
 try{const P=await bookPlan();A=P.up.length+P.dn.length+P.su.length+P.sd.length;let k=0;
  for(const u of P.up){say(`드라이브에 보관하는 중 ${up+1}/${P.up.length} · ${u.title}. 끝날 때까지 화면을 켜 두세요`);await again(async()=>Drive.save(`교재_${u.id}_v${u.ver}.zip`,await Books.zip(u.id),'application/zip'));up++}
  for(const id of P.dn){say(`드라이브에서 받는 중 ${dn+1}/${P.dn.length}. 끝날 때까지 이 화면을 켜 두세요`);await again(async()=>Books.add(await(await Drive.read(P.R[id].f.id)).blob()));dn++}
  for(const id of P.su){say(`읽어 주는 소리를 드라이브에 보관하는 중 ${++k}/${P.su.length}. 끝날 때까지 화면을 켜 두세요`);await again(async()=>Drive.save(`소리_${id}_v${(await Books.snd())[id]}.zip`,await Books.sndZip(id),'application/zip'));up++}k=0;
  for(const id of P.sd){say(`읽어 주는 소리를 드라이브에서 받는 중 ${++k}/${P.sd.length}. 끝날 때까지 이 화면을 켜 두세요`);await again(async()=>Books.add(await(await Drive.read(P.T[id].f.id)).blob()));dn++}
  return{up,dn,ns:!P.L.length?0:!Object.keys(await Books.snd()).length&&!Object.keys(P.T).length,no:!P.L.length&&!Object.keys(P.R).length}}
 catch(e){throw err(`${up+dn}/${A}개까지 하고 멈췄습니다(${e.message}). ${e.code=='auth'?'드라이브를 다시 연결한 뒤 ':''}다시 누르면 이어서 합니다`,e.code)}
 finally{document.removeEventListener('visibilitychange',awake);try{await wl?.release()}catch(e){}}}
/* ---- 앱에 보여 줄 묶음 ---- */
let LM=['',0];
const panel=()=>`<section class="pn" id="cp"><h3>교재와 백업</h3><p class="s" id="cpst" style="margin-top:4px">${line()}</p><div class="cpb"><button class="tb pri" data-cp="book">교재 넣기</button><button class="tb" data-cp="conn">${Drive.tok()?'지금 드라이브에 저장':'드라이브 연결'}</button>${Drive.tok()?'<button class="tb" data-cp="books"'+(document.querySelector('#wel')?'>드라이브에서 교재 받기':'>교재를 드라이브와 맞추기')+'</button>':''}<button class="tb" data-cp="out">기록 파일로 받기</button></div><p class="s" id="cpm" role="status">${Date.now()-LM[1]<6e4?LM[0]:''}</p></section>`;
const msg=t=>{LM=[t,Date.now()];const e=document.querySelector('#cpm');if(e)e.textContent=t;else window.toastX?.(t)};
const pick=()=>{const i=document.createElement('input');i.type='file';i.multiple=true;i.id='zipIn';i.hidden=true;document.body.append(i);i.onchange=async()=>{let n=0,m=0;try{for(const f of i.files){const r=await Books.add(f,(a,b)=>msg(`${f.name} 넣는 중 ${Math.round(a/b*100)}%`));n+=r.u;m+=r.s}msg([n&&`교재 ${n}단원`,m&&`소리 ${m}단원`].filter(Boolean).join('과 ')+'을 넣었습니다');setTimeout(()=>location.reload(),600)}catch(e){msg(e?.name=='QuotaExceededError'?'기기에 빈 공간이 모자랍니다':'넣지 못했습니다: '+e.message)}finally{i.remove()}};i.click()};
async function conn(){try{if(!Drive.tok())await Drive.connect();const o=await sync();msg(o?'기록을 드라이브에 저장했습니다. 교재까지 보관하거나 받으려면 와이파이에서 「교재를 드라이브와 맞추기」를 눌러 주세요':'저장하지 못했습니다: '+bad)}catch(e){msg(e.message)}window.redrawX?.();return!!Drive.tok()}
document.addEventListener('click',async e=>{if(e.target.closest('#sv2')){e.stopPropagation();return conn()}const b=e.target.closest('[data-cp]');if(!b)return;e.stopPropagation();const k=b.dataset.cp;
 if(k=='book')return pick();if(k=='conn'){if(await conn()&&document.querySelector('#wel')){boot0();try{const r=await syncBooks(msg);if(r.dn)return location.reload();msg('드라이브에 보관된 교재가 없습니다. 교재 묶음 파일을 넣어 주세요')}catch(x){msg(x.message)}}return}
 if(k=='out'){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({app:'cpla1',v:1,saved:new Date().toISOString(),units:await localAll()})],{type:'application/json'}));a.download='노무사1차_기록.json';a.click();return setTimeout(()=>URL.revokeObjectURL(a.href),4000)}
 if(k=='books'){b.disabled=true;try{const r=await syncBooks(msg);msg(r.up||r.dn?`다 끝났습니다. 보관 ${r.up}개, 받기 ${r.dn}개`:r.no?'이 기기에도 드라이브에도 교재가 없습니다. 「교재 넣기」로 zip을 넣거나, 교재가 있는 기기에서 같은 구글 계정으로 「교재를 드라이브와 맞추기」를 먼저 눌러 주세요':r.ns?'교재는 다 맞춰져 있습니다. AI 소리는 이 기기에도 드라이브에도 없습니다. 「소리_전체.zip」을 한 기기에서 「교재 넣기」로 넣은 뒤, 그 기기에서 이 버튼을 눌러야 드라이브로 옮겨집니다':'다 맞춰져 있습니다. 이 기기와 드라이브의 교재와 소리가 같습니다');if(r.dn)setTimeout(()=>location.reload(),600)}catch(x){msg(x.message)}b.disabled=false}},true);
/* ---- 화면 코드가 쓰는 db ---- */
const snap=v=>({exists:!!v,data:()=>v&&JSON.parse(JSON.stringify(v)),metadata:{}});
const db={doc:p=>({onSnapshot(f){const id=p.replace(/^progress\//,'');(subs[id]=subs[id]||[]).push(f);get(p).then(v=>f(snap(v)),()=>f(snap(null)))},async set(v){if(p.startsWith('backup/'))return;chg.add(p.replace(/^progress\//,''));await upd(p,v);chg.add(p.replace(/^progress\//,''));dirty=true;paint();later()}})};
window.claude={use:async n=>n=='db'?db:null};
/* ---- 시작 ---- */
const load=s=>new Promise((ok,no)=>{const e=document.createElement('script');e.src=s;e.onload=ok;e.onerror=()=>no(new Error(s));document.body.append(e)});
function boot0(m=''){document.querySelector('#app').hidden=true;let w=document.querySelector('#wel');if(!w){w=document.createElement('main');w.id='wel';document.body.append(w)}w.innerHTML=`<h1>노무사 1차 회독</h1><p>교재 묶음 파일을 넣으면 시작합니다. 전에 쓰던 기기가 있으면 드라이브를 연결해서 받을 수 있습니다.</p>${m?`<p class="hot">${m}</p>`:''}${panel()}`}
async function boot(){let U=[];try{const N='serviceWorker'in navigator?navigator.serviceWorker:null,had=!!N?.controller;if(N){const g=N.register('sw.js',{updateViaCache:'none'});
  /* 새 판이 받아지면 처음 화면에서만 갈아 끼운다 */
  if(had){g.catch(()=>{});
   /* 아이폰은 앱을 닫지 않고 되살리는 일이 많아, 다시 볼 때마다 새 판이 있는지 확인한다 */
   let ck=Date.now();document.addEventListener('visibilitychange',()=>{if(document.visibilityState=='visible'&&Date.now()-ck>12e4){ck=Date.now();N.getRegistration().then(r=>r?.update()).catch(()=>{})}});N.addEventListener('controllerchange',()=>{window.UPD=1;if(!window.CPLA.units.length||window.canSwap?.())location.reload()})}
  else{await g;await N.ready;if(!N.controller)await new Promise(ok=>{N.addEventListener('controllerchange',ok,{once:true});setTimeout(ok,2500)});if(!N.controller&&!sessionStorage.getItem('cpla1:rl')){sessionStorage.setItem('cpla1:rl','1');return location.reload()}}}
  U=await Books.list()}catch(e){return boot0('이 브라우저에서는 교재를 저장할 수 없습니다. 크롬이나 삼성 인터넷에서 열어 주세요.')}
 if(!U.length){boot0();if(Drive.tok())bookPlan().then(P=>P.dn.length&&msg(`드라이브에 교재 ${P.dn.length}단원이 있습니다. 「드라이브에서 교재 받기」를 누르세요`),()=>{});return}const c=U.find(u=>u.id==ls.get('cpla1:cur'))||U[0];window.CPLA.units=U;window.CPLA.cur=c.id;try{await preload()}catch(e){}
 try{for(const f of c.files)await load(`u/${c.id}/${f}?v=${c.ver}`);await load('app.js');sessionStorage.removeItem('cpla1:re')}catch(e){ls.del('cpla1:units');if(!sessionStorage.getItem('cpla1:re')){sessionStorage.setItem('cpla1:re','1');return location.reload()}return boot0(`「${c.title}」을 열지 못했습니다. 교재 묶음을 다시 넣어 주세요.`)}if(Drive.tok())sync()}
/* 설정의 「새 버전 확인」: 새 판을 바로 받아 갈아 끼운다. 기록은 건드리지 않는다 */
async function fresh(say){const N=navigator.serviceWorker;if(!N)return location.reload();if(window.UPD)return location.reload();say('확인하는 중입니다');let go=0;N.addEventListener('controllerchange',()=>{go=1;location.reload()});
 try{const r=await N.getRegistration();await r.update();if(!r.installing&&!r.waiting){await new Promise(z=>setTimeout(z,600));if(!go&&!r.installing&&!r.waiting)return say('지금이 최신 버전입니다. 방금 고친 것이면 1~2분 뒤에 다시 눌러 주세요')}say('새 버전을 받는 중입니다. 곧 저절로 바뀝니다');setTimeout(()=>go||say('받지 못했습니다. 인터넷을 확인하고 다시 눌러 주세요'),40000)}catch(e){say('확인하지 못했습니다. 인터넷을 확인해 주세요')}}
window.CPLA={VER:48,fresh,NEED:{"n1-t05":2,"n0-h01":20,"n0-c02":20,"n0-c03":20,"n0-c04":20,"n0-c05":20,"n1-h02":20,"n1-h03":20,"n1-h04":20,"n1-h05":20,"n1-h10":20,"n1-h11":20,"n1-h13":20,"n1-h14":20,"n1-h15":20,"n1-h16":7,"n1-h17":20,"n1-h20":20,"n1-h22":20,"n1-h24":20,"n1-h25":20,"n1-h26":4,"n1-h28":20,"n1-c10":20,"n1-h29":20,"n1-h30":20,"n1-h31":20,"n1-h315":20,"n1-h32":16,"n1-h33":20,"n1-h37":20,"n1-c16":20,"n2-h39":20,"n2-h40":20,"n2-h41":20,"n2-h42":4,"n2-h43":20,"n2-h44":20,"n2-h45":20,"n2-h46":20,"n2-h47":20,"n2-h49":20,"n2-h50":20,"n2-h51":20,"n2-h512":20,"n2-h52":20,"n3-l02":20,"n3-l03":20,"n3-l08":20,"n3-l09":20,"n3-l01":20,"n3-l04":20,"n3-l07":20,"n3-l11":20,"n3-l12":20,"n3-l06":20,"n3-l13":20,"n3-l05":20,"m1-c1":21,"m1-c6":19,"m1-c7":19,"m2-c11":19,"m2-c13":19,"m2-c14":19,"m2-c15":19,"m2-c16":19,"m3-c18":19,"m3-c19":19,"m3-c20":19,"m3-c22":19,"m3-c24":19,"m1-c8":19,"m1-c2":21,"m1-c3":21,"m1-c4":20,"m1-c5":20,"m1-c9":20,"m1-c10":20,"m2-c12":20,"m2-c17":20,"m3-c21":20,"m3-c23":20,"n4-f1":1,"n3-l10":21},CFG,Books,Drive,sync,panel,status,merge,localAll,absorb,PX,room,units:[]};boot();
})();
