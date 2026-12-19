// CREDICOMPANY - Service Worker de actualización
// No almacena archivos en caché: deja que el navegador solicite los recursos al servidor.
self.addEventListener("install", event => {
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(self.clients.claim());
});

// Sin listener fetch: no interceptar solicitudes ni servir archivos antiguos.
