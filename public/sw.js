// No guardar respuestas de sesión ni adjuntos en la caché de la PWA.
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', event => event.waitUntil(
  caches.delete('gestion-nexo-shell-v1').then(() => self.clients.claim())
))
