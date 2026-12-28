// Permite instalar el juego y jugar sin internet. Siempre intenta bajar la versión nueva primero.
const C="cuatro-mundos-2", F=["./","index.html","estilos.css","manifest.json","icono.png","libs/three.min.js","personajes/autos.js","documentos/guion.js","sonidos/sonidos.js","codigo/mapa.js","codigo/graficos.js","codigo/autos3d.js","codigo/juego.js","codigo/menu.js"];
self.addEventListener("install",e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F))));
self.addEventListener("fetch",e=>{ if(e.request.method!=="GET")return;
  e.respondWith(fetch(e.request).then(r=>{ const k=r.clone(); caches.open(C).then(c=>c.put(e.request,k)); return r; }).catch(()=>caches.match(e.request))); });
