const V="scaner-v18";
/* modelele de citire sunt mari: stau separat și se descarcă o singură dată, nu la fiecare versiune */
const M="modele-v6";
const F=["./","index.html","app.js","db.js","db2.js","analiza.js","nutriscore.js","ocr.js","manifest.webmanifest","icon-192.png","icon-512.png"];
const MODELE=["pp/ort.wasm.min.js","pp/ort-wasm-simd-threaded.mjs","pp/ort-wasm-simd-threaded.wasm","pp/det.onnx","pp/rec.onnx","pp/dict.txt"];
const nou=u=>new Request(u,{cache:"reload"});
self.addEventListener("install",e=>e.waitUntil((async()=>{
  const m=await caches.open(M);
  for(const u of MODELE) if(!await m.match(u)) await m.add(nou(u));
  await (await caches.open(V)).addAll(F.map(nou));
  await self.skipWaiting();
})()));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V&&x!==M).map(x=>caches.delete(x)))).then(()=>clients.claim())));
self.addEventListener("fetch",e=>e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request))));
