/* ======================================================================
   TRABAJADOR DE SERVICIO (service worker)
   ----------------------------------------------------------------------
   Solo hace una cosa: guardar la herramienta en el movil para que siga
   abriendose sin cobertura. En campo no siempre hay red, y si Android
   descarta la pestania mientras estas en una mesa, sin esto no se puede
   volver a abrir.

   OJO: el navegador solo admite esto cuando la pagina se sirve por https
   con un certificado de verdad. Desde el servidor local con certificado
   propio no se registra, y no pasa nada: la herramienta funciona igual
   mientras la pestania siga abierta.

   La version NO se escribe aqui: llega en la direccion con la que la
   pagina lo registra (sw.js?v=1.0.0), para que siga habiendo un unico
   sitio donde se declara.
   ====================================================================== */
const VERSION = new URL(self.location.href).searchParams.get("v") || "0";
const CACHE = "registro-campo-v" + VERSION;
const FICHEROS = [
  "index.html",
  "manifest.webmanifest",
  "icono-192.png",
  "icono-512.png"
];

self.addEventListener("install", (evento) => {
  evento.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(FICHEROS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (evento) => {
  evento.waitUntil(
    caches.keys()
      .then((claves) => Promise.all(claves.filter((c) => c !== CACHE).map((c) => caches.delete(c))))
      .then(() => self.clients.claim())
  );
});

/* Primero lo guardado y despues la red: en campo importa mas abrir rapido
   y sin cobertura que tener la ultima version al segundo. La copia se
   refresca por detras para la proxima vez. */
self.addEventListener("fetch", (evento) => {
  if(evento.request.method !== "GET") return;
  evento.respondWith(
    caches.match(evento.request).then((guardado) => {
      const desdeRed = fetch(evento.request).then((respuesta) => {
        if(respuesta && respuesta.ok){
          const copia = respuesta.clone();
          caches.open(CACHE).then((cache) => cache.put(evento.request, copia));
        }
        return respuesta;
      }).catch(() => guardado);
      return guardado || desdeRed;
    })
  );
});
