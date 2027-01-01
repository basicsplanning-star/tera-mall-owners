const PACK='pack-b7123eab3c.bin';
const V='tera-v2',ENC='tera-enc-v1',T={svg:'image/svg+xml',png:'image/png',jpg:'image/jpeg',js:'text/javascript; charset=utf-8'};
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('tera-')&&![V,ENC,'tera-key'].includes(k))await caches.delete(k);await self.clients.claim()})()));
const bytes=h=>Uint8Array.from(h.match(/../g),x=>parseInt(x,16));
let mem=null;
const pack=()=>mem??=(async()=>{const c=await caches.open(ENC);let r=await c.match(PACK);if(!r){r=await fetch(PACK);if(!r.ok)throw 0;for(const k of await c.keys())await c.delete(k);await c.put(PACK,r.clone())}const b=await r.arrayBuffer(),n=new DataView(b).getUint32(0,true);return{b,o:4+n,i:JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n)))}})().catch(e=>{mem=null;throw e});
async function plain(u){const k=await(await caches.open('tera-key')).match('/tera-key');if(!k)return new Response('',{status:403});const q=await pack(),name=decodeURIComponent(u.split('/').pop()),x=q.i[name];if(!x)return new Response('',{status:404});
 const d=new Uint8Array(q.b,q.o+x[0],x[1]),key=await crypto.subtle.importKey('raw',bytes(await k.text()),'AES-GCM',false,['decrypt']),y=await crypto.subtle.decrypt({name:'AES-GCM',iv:d.slice(0,12)},key,d.slice(12));
 return new Response(new Blob([y]).stream().pipeThrough(new DecompressionStream('gzip')),{headers:{'content-type':T[name.split('.').pop()]||'application/octet-stream','cache-control':'no-store'}})}
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==location.origin)return;const p=u.origin+u.pathname;
 if(u.pathname.includes('/dwg/'))return e.respondWith(plain(p).catch(()=>new Response('',{status:502})));
 if(p.endsWith('.bin'))return;
 e.respondWith((async()=>{const c=await caches.open(V);try{const n=await fetch(r,{cache:'no-cache'});if(n.ok)c.put(p,n.clone());return n}catch{return(await c.match(p))||Response.error()}})())});
