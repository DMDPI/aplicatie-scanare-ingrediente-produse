const V="scaner-v9";
const F=["./","index.html","app.js","db.js","db2.js","analiza.js","ocr.js","manifest.webmanifest","icon-192.png","icon-512.png",
"lib/tesseract.min.js","lib/worker.min.js","lib/tesseract-core-simd-lstm.wasm.js","lib/tesseract-core-lstm.wasm.js","lib/ron.traineddata.gz","lib/eng.traineddata.gz"];
self.addEventListener("install",e=>e.waitUntil(caches.open(V).then(c=>c.addAll(F.map(u=>new Request(u,{cache:"reload"})))).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>clients.claim())));
self.addEventListener("fetch",e=>e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request))));
