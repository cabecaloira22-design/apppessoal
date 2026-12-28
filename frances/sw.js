/* Só cuida desta pasta. Nunca guarda respostas do banco nem do login. */
const V='4.1.0',CASCA='ademain-casca-'+V,MIDIA='ademain-midia-1';
const ARQ=['./','index.html','estilo.css','config.js','motor.js','dados.js','sessao.js','palavras.js','telas.js','palavras.json','curso.json','verbos.json','cenas.json','manifest.json','icone-180.png','icone-192.png','lib/supabase.js','lib/icones.css','lib/icones.woff2',
 ...['A1','A2','B1','B2','C1'].map(n=>`pacotes/${n}.json`)];
self.addEventListener('install',e=>e.waitUntil(caches.open(CASCA).then(c=>c.addAll(ARQ.map(u=>new Request(u,{cache:'reload'}))))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('ademain-casca-')&&k!==CASCA).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('message',e=>{if(e.data==='atualizar')self.skipWaiting();});
/* O Safari pede o áudio em pedaços: respondemos com o pedaço certo. */
async function pedaco(req,res){const r=/bytes=(\d+)-(\d*)/.exec(req.headers.get('range')||'');if(!r)return res;const b=await res.arrayBuffer(),i=+r[1],f=r[2]?Math.min(+r[2],b.byteLength-1):b.byteLength-1;return new Response(b.slice(i,f+1),{status:206,headers:{'Content-Type':'audio/mpeg','Content-Range':`bytes ${i}-${f}/${b.byteLength}`,'Content-Length':String(f-i+1),'Accept-Ranges':'bytes'}});}
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url),base=new URL('./',self.location).pathname;
  if(e.request.method!=='GET'||u.origin!==location.origin||!u.pathname.startsWith(base))return;
  if(u.pathname.endsWith('.mp3')){e.respondWith((async()=>{const c=await caches.open(MIDIA),g=await c.match(u.pathname);if(g)return pedaco(e.request,g);const r=await fetch(u.pathname);if(r.status===200)await c.put(u.pathname,r.clone());return r.ok?pedaco(e.request,r):r;})());return;}
  if(u.pathname.endsWith('.webp')){e.respondWith((async()=>{const c=await caches.open(MIDIA),g=await c.match(u.pathname);if(g)return g;const r=await fetch(e.request);if(r.status===200)await c.put(u.pathname,r.clone());return r;})());return;}
  e.respondWith((async()=>{const c=await caches.open(CASCA),g=await c.match(e.request.mode==='navigate'?'index.html':u.pathname,{ignoreSearch:true});return g||fetch(e.request);})());
});
