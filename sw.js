/* Service worker Portal Arsip Digital — aset statis: cache dulu + segarkan di latar.
   Navigasi: jaringan dulu, cadangan offline. API Google Apps Script TIDAK PERNAH di-cache.
   Naikkan VERSI setiap rilis agar pengguna mendapat berkas terbaru. */
const VERSI = 'pad-v1.0.0';
const ASET = ['./', './index.html', './css/style.css?v=1.0.0', './js/config.js?v=1.0.0', './js/inti.js?v=1.0.0', './js/publik.js?v=1.0.0', './js/internal.js?v=1.0.0', './js/modul.js?v=1.0.0',
  './manifest.json', './icons/icon-192.png', './icons/icon-512.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(VERSI).then((c) => c.addAll(ASET)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== VERSI).map((x) => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET') return;                                                   // POST API lewat langsung
  if (/script\.google(usercontent)?\.com|googleapis\.com\/oauth|accounts\.google\.com/.test(url.hostname + url.pathname)) return;   // API & login: jaringan
  if (req.mode === 'navigate') { e.respondWith(fetch(req).then((r) => { const s = r.clone(); caches.open(VERSI).then((c) => c.put('./index.html', s)); return r; }).catch(() => caches.match('./index.html'))); return; }
  if (url.origin === location.origin || /fonts\.(googleapis|gstatic)\.com|cdn\.jsdelivr\.net/.test(url.hostname)) {
    e.respondWith(caches.match(req).then((hit) => {
      const net = fetch(req).then((r) => { if (r && (r.ok || r.type === 'opaque')) { const s = r.clone(); caches.open(VERSI).then((c) => c.put(req, s)); } return r; }).catch(() => hit);
      return hit || net;
    }));
  }
});
