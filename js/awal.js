// Dijalankan sebelum tampilan muncul supaya tema tidak berkedip.
(function () {
  var d = document.documentElement, t = null;
  try { t = localStorage.getItem('gu.tema'); } catch (e) { /* penyimpanan diblokir */ }
  if (t !== 'terang' && t !== 'gelap') t = matchMedia('(prefers-color-scheme: dark)').matches ? 'gelap' : 'terang';
  d.dataset.tema = t;
  var m = document.querySelector('meta[name="theme-color"]');
  if (m) m.content = t === 'gelap' ? '#1D1830' : '#F8F4FC';
  // Gambar utama diminta sekarang, tanpa menunggu modul selesai dimuat.
  var h = location.hash.replace(/^#\/?/, ''), ada = false, ke = '';
  try { ada = !!localStorage.getItem('gu.token'); ke = localStorage.getItem('gu.buka'); } catch (e) { /* penyimpanan diblokir */ }
  if (!ada || (!h && ke === 'dashboard')) h = ada ? 'hari-ini' : '';
  if (h && h !== 'hari-ini') return;
  var l = document.createElement('link');
  l.rel = 'preload'; l.as = 'image'; l.setAttribute('fetchpriority', 'high');
  l.href = './img/' + (h ? 'dashboard' : innerWidth < 900 ? 'hero' : 'darat') + (innerWidth < 900 ? '-hp-' : '-') + (t === 'gelap' ? 'malam' : 'siang') + '.webp';
  document.head.appendChild(l);
})();
