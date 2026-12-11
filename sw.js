// Offline support: app files are cached so the app opens with no signal in the yard.
const VERSION = 'dg-v15';
const SHELL = ['./', 'index.html', 'app.css', 'config.js', 'manifest.webmanifest', 'js/app.js', 'js/map.js', 'js/illus.js', 'js/geo.js', 'js/store.js',
  'data/terrain.json', 'data/land-summer.jpg', 'data/land-winter.jpg', 'data/course-default.json', 'icons/icon-192.png', 'icons/apple-touch-icon.png', 'icons/logo.jpg', 'icons/logo-192.jpg', 'icons/favicon-32.png', 'img/wedding-360.jpg', 'img/wedding.jpg'];
const IMG_HOSTS = ['vginmaps.vdem.virginia.gov', 'server.arcgisonline.com'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => caches.open(VERSION)).then(c => c.add('js/firebase.bundle.js').catch(() => {})).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION && k !== 'dg-img').map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (IMG_HOSTS.includes(url.hostname)) { // aerial photos: keep a copy for offline use
    e.respondWith(caches.open('dg-img').then(async c => { const hit = await c.match(req); if (hit) return hit; try { const res = await fetch(req); if (res.ok || res.type === 'opaque') { c.put(req, res.clone()); trim(c); } return res; } catch (err) { return hit || Response.error(); } }));
    return;
  }
  if (url.origin !== location.origin) return;
  // app files: answer from cache straight away, refresh the cache in the background
  e.respondWith(caches.open(VERSION).then(async c => {
    const hit = await c.match(req, { ignoreSearch: true });
    const net = fetch(req).then(res => { if (res.ok) c.put(req, res.clone()); return res; }).catch(() => hit);
    return hit || net;
  }));
});
async function trim(c) { const keys = await c.keys(); for (let i = 0; i < keys.length - 60; i++) await c.delete(keys[i]); }
