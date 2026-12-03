import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';
const files=fs.readdirSync('dist',{recursive:true,withFileTypes:true}).filter(e=>e.isFile()&&e.name!=='sw.js').map(e=>path.relative('dist',path.join(e.parentPath??e.path,e.name)).replaceAll('\\','/')).sort();
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const manifest=Object.fromEntries(files.map(f=>[f,sha(fs.readFileSync(path.join('dist',f)))]));
if(!manifest['index.html'])throw Error('Missing index.html');
const version=sha(JSON.stringify({policy:2,manifest}));
fs.writeFileSync('dist/sw.js',`const PREFIX='samsungdang-katabook-';const CACHE=PREFIX+'${version}';const MANIFEST=${JSON.stringify(manifest)};
const url=f=>new URL(f,self.registration.scope).href;
const hash=async r=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await r.clone().arrayBuffer())),b=>b.toString(16).padStart(2,'0')).join('');
self.addEventListener('install',e=>e.waitUntil((async()=>{try{const c=await caches.open(CACHE);for(const [f,digest] of Object.entries(MANIFEST)){const r=await fetch(url(f),{cache:'no-store'});if(!r.ok||await hash(r)!==digest)throw Error('Asset integrity: '+f);await c.put(url(f),r)}await c.put(url('./'),(await c.match(url('index.html'))).clone())}catch(err){await caches.delete(CACHE);throw err}})()));
// No skipWaiting or clients.claim: existing controlled pages keep their own release.
self.addEventListener('activate',e=>e.waitUntil((async()=>{const previous=(await caches.keys()).filter(k=>k.startsWith(PREFIX)&&k!==CACHE);await Promise.all(previous.slice(0,-1).map(k=>caches.delete(k)))})()));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return;const u=new URL(e.request.url);const rel=u.pathname.slice(new URL(self.registration.scope).pathname.length);if(e.request.mode==='navigate'&&(rel===''||rel==='index.html')){e.respondWith(caches.open(CACHE).then(c=>c.match(url('index.html'))).then(r=>r??Response.error()));return}if(Object.hasOwn(MANIFEST,rel)){e.respondWith((async()=>{const c=await caches.open(CACHE);const cached=await c.match(url(rel));if(cached)return cached;const r=await fetch(url(rel),{cache:'no-store'});if(!r.ok||await hash(r)!==MANIFEST[rel])return Response.error();await c.put(url(rel),r.clone());return r})());return} });`);
