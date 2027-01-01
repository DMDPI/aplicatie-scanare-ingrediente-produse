const V="scaner-v39";
/* modelele de citire sunt mari: stau separat și se descarcă o singură dată, nu la fiecare versiune */
const M="modele-v6";
const F=["./","index.html","app.js","db.js","db2.js","inci.js","extra.js","extra.css","db3.js","euri.js","dictionar.js","analiza.js","nutriscore.js","cod.js","cod/zxing.js","cod/zxing_reader.wasm","ocr.js","tabel.js","nume.js","citire.js","aditivi.js","ce-contine/","ce-contine/index.html","ce-contine/app.js","ce-contine/manifest.webmanifest","ce-contine/icon-192.png","ce-contine/icon-512.png","manifest.webmanifest","icon-192.png","icon-512.png"];
const MODELE=["pp/ort.wasm.min.js","pp/ort-wasm-simd-threaded.mjs","pp/ort-wasm-simd-threaded.wasm","pp/det.onnx","pp/rec.onnx","pp/dict.txt"];
const nou=u=>new Request(u,{cache:"reload"});
self.addEventListener("install",e=>e.waitUntil((async()=>{
  const m=await caches.open(M);
  for(const u of MODELE) if(!await m.match(u)) await m.add(nou(u));
  await (await caches.open(V)).addAll(F.map(nou));
  await self.skipWaiting();
})()));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V&&x!==M).map(x=>caches.delete(x)))).then(()=>clients.claim())));
/* cu aceste două antete pagina are voie să folosească mai multe nuclee ale procesorului la citire */
self.addEventListener("fetch",e=>new URL(e.request.url).origin===location.origin&&e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request)).then(r=>{
  if(!r.status) return r;
  const h=new Headers(r.headers);
  h.set("Cross-Origin-Opener-Policy","same-origin");h.set("Cross-Origin-Embedder-Policy","require-corp");
  return new Response(r.body,{status:r.status,statusText:r.statusText,headers:h});
})));
