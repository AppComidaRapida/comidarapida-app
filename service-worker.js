// Caché de la aplicación: permite abrirla rápido y mostrar la interfaz sin conexión.
// Los datos (Firestore) siempre vienen de la red o del caché propio de Firestore.
const CACHE = "brasa-v1";
const SHELL = [
  "./", "index.html", "css/styles.css", "manifest.webmanifest",
  "icons/icon-192.png", "icons/icon-512.png",
  "js/main.js", "js/arranque.js", "js/datos.js", "js/estados.js", "js/firebase-config.js",
  "js/firebase.js", "js/state.js", "js/ui.js",
  "js/views/cliente.js", "js/views/admin.js", "js/views/repartidor.js", "js/views/acceso.js"
];
const EXTERNOS = ["www.gstatic.com", "fonts.googleapis.com", "fonts.gstatic.com"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys()
    .then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || (u.origin !== location.origin && !EXTERNOS.includes(u.hostname))) return;
  // Red primero; si falla, lo guardado.
  e.respondWith(fetch(e.request).then((r) => {
    if (r.ok) { const copia = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copia)); }
    return r;
  }).catch(() => caches.match(e.request).then((r) => r || caches.match("index.html"))));
});
