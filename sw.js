// Naikkan VERSI setiap kali berkas aplikasi diperbarui.
const VERSI = 'growup-1.0.0';
const INTI = ['./', './index.html', './manifest.json', './css/gaya.css', './css/halaman.css', './css/beranda.css',
  './js/awal.js', './js/app.js', './js/api.js', './js/ikon.js', './js/lembar.js', './js/logika.js', './js/simpan.js', './js/ui.js', './js/util.js', './js/unduh.js',
  './js/halaman/beranda.js', './js/halaman/hariini.js', './js/halaman/jelajah.js', './js/halaman/belajar.js', './js/halaman/tugas.js', './js/halaman/brankas.js', './js/halaman/laporan.js', './js/halaman/lain.js',
  './font/jakarta.woff2', './font/outfit.woff2', './font/fraunces-italic.woff2', './ikon/icon-192.png', './ikon/favicon-48.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSI).then(c => c.addAll(INTI.map(u => new Request(u, { cache: 'reload' })))));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('growup-') && n !== VERSI).map(n => caches.delete(n)))).then(() => self.clients.claim()));
});
self.addEventListener('message', e => { if (e.data === 'pakai') self.skipWaiting(); });

self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  // Backend, Google, dan metode selain GET tidak pernah disimpan.
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (u.pathname.endsWith('/js/config.js')) { e.respondWith(segarDiBelakang(e)); return; }
  if (e.request.mode === 'navigate') { e.respondWith(caches.match('./index.html', { ignoreSearch: true }).then(r => r || fetch(e.request))); return; }
  // Gambar dan pustaka besar disimpan saat pertama kali dipakai.
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request).then(b => {
    if (b.ok && b.type === 'basic') { const s = b.clone(); caches.open(VERSI).then(c => c.put(e.request, s)); }
    return b;
  })));
});
/** config.js bisa Anda ubah kapan saja: pakai simpanan, ambil versi baru, beri tahu bila berbeda. */
async function segarDiBelakang(e) {
  const c = await caches.open(VERSI), lama = await c.match('./js/config.js');
  const baru = fetch(new Request('./js/config.js', { cache: 'no-cache' })).then(async r => {
    if (!r.ok) return r;
    const teks = await r.clone().text(), dulu = lama ? await lama.clone().text() : null;
    await c.put('./js/config.js', r.clone());
    if (dulu !== null && dulu !== teks) (await self.clients.matchAll()).forEach(k => k.postMessage('config-baru'));
    return r;
  });
  if (!lama) return baru;
  e.waitUntil(baru.catch(() => {}));
  return lama;
}
