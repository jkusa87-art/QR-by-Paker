const C = 'paker-qr-v10', F = ['./', 'index.html', 'qrcode.js', 'jsQR.js', 'i18n.js', 'core.js', 'logo.js', 'app.js', 'paker-ads.js', 'paker-theme.js', 'style.css', 'paker-settings-sdk.js', 'settings-profile-ui.js', 'settings-profile.css', 'qr-appearance.js', 'icon.png', 'register-sw.js', 'manifest.webmanifest'];
const urls = new Set(F.map(f => new URL(f, self.registration.scope).href));
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(F)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => /^paker-qr-v\d+$/.test(k) && k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  u.search = ''; u.hash = '';
  if (!urls.has(u.href)) return;
  e.respondWith(caches.open(C).then(async c => {
    const cached = await c.match(u.href);
    return cached || fetch(e.request);
  }));
});
