const C = 'paker-qr-v9-assistant-pilot', F = ['./', 'index.html', 'qrcode.js', 'jsQR.js', 'i18n.js', 'core.js', 'logo.js', 'app.js', 'assistant-core.js', 'assistant-panel.js', 'qr-assistant.js', 'paker-ads.js', 'paker-theme.js', 'style.css', 'icon.png'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(C).then((c) => c.addAll(F)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== C).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => e.respondWith(fetch(e.request).catch(() => caches.match(e.request))));
// v1.0.0
