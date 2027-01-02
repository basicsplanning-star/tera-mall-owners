const PACK='pack-b7123eab3c.bin',CORE='core-b7123eab3c.bin',SHELL=['./','api.js','ext.js','app.js','calc.js','schema.js','manifest.webmanifest','front.jpg','front-p.jpg','tera-192.png'];
const V='tera-v19',ENC='tera-enc-v1',T={svg:'image/svg+xml',png:'image/png',jpg:'image/jpeg',js:'text/javascript; charset=utf-8'};
self.addEventListener('install',e=>e.waitUntil((async()=>{const c=await caches.open(V);await Promise.all(SHELL.map(async f=>{const r=await fetch(f,{cache:'no-cache'});if(!r.ok)throw new Error(f);await c.put(new URL(f,self.registration.scope).href,r)}));await self.skipWaiting()})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('tera-')&&![V,ENC,'tera-key'].includes(k))await caches.delete(k);await self.clients.claim()})()));
const bytes=h=>Uint8Array.from(h.match(/../g),x=>parseInt(x,16));
const mem={};
const pack=f=>mem[f]??=(async()=>{const c=await caches.open(ENC);let r=await c.match(f);if(!r){r=await fetch(f);if(!r.ok)throw 0;for(const k of await c.keys())if(!k.url.endsWith(PACK)&&!k.url.endsWith(CORE))await c.delete(k);await c.put(f,r.clone())}const b=await r.arrayBuffer(),n=new DataView(b).getUint32(0,true);return{b,o:4+n,i:JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n)))}})().catch(e=>{delete mem[f];throw e});
async function plain(u){const k=await(await caches.open('tera-key')).match('/tera-key');if(!k)return new Response('',{status:403});const name=decodeURIComponent(u.split('/').pop());let q=await pack(CORE);if(!q.i[name])q=await pack(PACK);const x=q.i[name];if(!x)return new Response('',{status:404});
 const d=new Uint8Array(q.b,q.o+x[0],x[1]),key=await crypto.subtle.importKey('raw',bytes(await k.text()),'AES-GCM',false,['decrypt']),y=await crypto.subtle.decrypt({name:'AES-GCM',iv:d.slice(0,12)},key,d.slice(12));
 return new Response(new Blob([y]).stream().pipeThrough(new DecompressionStream('gzip')),{headers:{'content-type':T[name.split('.').pop()]||'application/octet-stream','cache-control':'no-store'}})}
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==location.origin)return;const p=u.origin+u.pathname;
 if(u.pathname.includes('/dwg/'))return e.respondWith(plain(p).catch(()=>new Response('',{status:502})));
 if(p.endsWith('.bin'))return;
 e.respondWith((async()=>{const c=await caches.open(V),h=await c.match(p.endsWith('/index.html')?p.slice(0,-10):p);if(h)return h;const n=await fetch(r);if(n.ok)c.put(p,n.clone());return n})())});

self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil((async()=>{const a=await self.clients.matchAll({type:'window',includeUncontrolled:true}),c=a.find(x=>x.url.startsWith(self.registration.scope)),h='#'+(e.notification.data?.go||'');if(c){await c.focus();c.postMessage({go:e.notification.data?.go})}else await self.clients.openWindow(self.registration.scope+h)})())});
self.addEventListener('push',e=>e.waitUntil((async()=>{let x={title:'اتحاد ملاك تيرا مول',text:'عندك إشعار جديد. افتح التطبيق للتفاصيل.',go:''};
 try{const r=await(await caches.open('tera-key')).match('/tera-news'),c=r&&await r.json();if(c){const a=new AbortController(),t=setTimeout(()=>a.abort(),12000),q=await(await fetch(c.api,{method:'POST',body:JSON.stringify({a:'news',t:c.t}),signal:a.signal})).json();clearTimeout(t);if(q.ok&&q.al[0])x=q.al[0]}}catch{}
 await self.registration.showNotification(x.title,{body:x.text,icon:'tera-192.png',tag:x.at||'tera',dir:'rtl',lang:'ar',data:{go:x.go}})})()));
