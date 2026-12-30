import { html, mentah, urlSah, tglWib } from './util.js';
import { ikon } from './ikon.js';
import { api, saatSesiHabis, terkonfigurasi } from './api.js';
import * as S from './simpan.js';
import * as L from './logika.js';
import { aksi, buka, gambarUlang, kabar, pasang } from './ui.js';
import { tangkap, pergi } from './lembar.js';

const HAL = {
  '': ['Beranda', () => import('./halaman/beranda.js')], 'hari-ini': ['Hari Ini', () => import('./halaman/hariini.js')], jelajah: ['Jelajah', () => import('./halaman/jelajah.js')],
  belajar: ['Belajar', () => import('./halaman/belajar.js')], tugas: ['Task Center', () => import('./halaman/tugas.js')], brankas: ['Brankas', () => import('./halaman/brankas.js')], laporan: ['Laporan', () => import('./halaman/laporan.js')],
  tumbuh: ['Tumbuh', () => import('./halaman/lain.js').then(m => m.tumbuh)], pengaturan: ['Pengaturan', () => import('./halaman/lain.js').then(m => m.pengaturan)], darurat: ['Akses darurat', () => import('./halaman/lain.js').then(m => m.darurat)]
};
const MENU = [['hari-ini', 'Hari Ini', 'hariini'], ['jelajah', 'Jelajah', 'jelajah'], ['belajar', 'Belajar', 'belajar'], ['tumbuh', 'Tumbuh', 'tumbuh'], ['brankas', 'Brankas', 'brankas']];
const INDUK = { tugas: 'hari-ini', laporan: 'brankas' };
const $ = id => document.getElementById(id);
export const masukkah = () => !!localStorage.getItem('gu.token');
export const profil = () => { try { return JSON.parse(localStorage.getItem('gu.profil')) || {}; } catch { return {}; } };
export const panggilan = () => S.atur('nama_panggilan') || profil().nama || '';

// ---- Tema
export function tema(t) {
  if (t) { t === 'ikut' ? localStorage.removeItem('gu.tema') : localStorage.setItem('gu.tema', t); terapkanTema(); }
  return localStorage.getItem('gu.tema') || 'ikut';
}
function terapkanTema() {
  const p = localStorage.getItem('gu.tema'), t = p || (matchMedia('(prefers-color-scheme: dark)').matches ? 'gelap' : 'terang');
  document.documentElement.dataset.tema = t; document.querySelector('meta[name="theme-color"]').content = t === 'gelap' ? '#1D1830' : '#F8F4FC';
  bingkai(); document.dispatchEvent(new CustomEvent('tema'));
}
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { if (tema() === 'ikut') terapkanTema(); });
export const gelap = () => document.documentElement.dataset.tema === 'gelap';

// ---- Bingkai: rel kiri (laptop), bar atas dan navigasi bawah (HP)
let kini = { nama: '', arg: [] };
function hitungKabar() { return masukkah() && S.status.siap ? L.pengingat(S.H(), Date.now()).semua.filter(r => r.status !== 'selesai').length : 0; }
const huruf = () => (panggilan() || profil().email || 'G').trim()[0].toUpperCase();
function tandaSinkron() {
  const s = S.status, n = s.sisa;
  const [i, t, k] = s.sibuk ? ['segar', 'Menyinkronkan', 'putar'] : s.luring ? ['awanputus', n ? `Luring, ${n} perubahan menunggu` : 'Luring', 'awas'] : s.galat ? ['awanputus', n ? `${n} perubahan belum terkirim` : s.galat, 'awas'] : ['awan', 'Tersimpan', ''];
  return html`<button type="button" class="sinkron ${k}" data-aksi="segarkan" title="${t}. Tekan untuk menyegarkan.">${ikon(i, 18)}<span>${t}</span></button>`;
}
function bingkai() {
  const aktif = INDUK[kini.nama] || kini.nama, app = kini.nama !== '' && kini.nama !== 'darurat', n = hitungKabar();
  document.body.dataset.hal = kini.nama || 'beranda'; document.body.classList.toggle('app', app);
  if (!app) { pasang($('rel'), ''); pasang($('atas'), ''); pasang($('bawah'), ''); return; }
  const tautan = (k, kls) => MENU.map(([h, l, i]) => html`<a href="#/${h}" class="${kls}" ${aktif === h && mentah('aria-current="page"')}>${ikon(i, 22)}<span>${l}</span></a>`);
  const lonceng = html`<button type="button" class="tbl-ikon lonceng" data-aksi="notifikasi" aria-label="Pengingat, ${n} menunggu">${ikon('lonceng', 22)}${n > 0 && html`<i>${n > 9 ? '9+' : n}</i>`}</button>`;
  gambarUlang($('rel'), html`<div class="rel"><nav class="rel-grup utama" aria-label="Menu utama">${tautan(0, 'rel-tautan')}</nav><div class="rel-grup"><a href="#/" class="tbl-ikon avatar" aria-label="Beranda, jalur hari ini">${huruf()}</a>${lonceng}</div>
    <div class="rel-grup"><a href="#/pengaturan" class="tbl-ikon" aria-label="Pengaturan" ${kini.nama === 'pengaturan' && mentah('aria-current="page"')}>${ikon('atur', 22)}</a><button type="button" class="tbl-ikon" data-aksi="tema" data-t="gelap" aria-label="Mode gelap" aria-pressed="${gelap()}">${ikon('bulan', 20)}</button><button type="button" class="tbl-ikon" data-aksi="tema" data-t="terang" aria-label="Mode terang" aria-pressed="${!gelap()}">${ikon('matahari', 20)}</button></div></div>`);
  gambarUlang($('atas'), html`<div class="atas"><a href="#/" class="merek" aria-label="GROW UP, ke Beranda">${ikon('logo', 26)}<b>GROW UP</b></a><button type="button" class="cari-palsu" data-aksi="cari">${ikon('cari', 18)}<span>Cari peluang, pelatihan, tugas</span></button><div class="atas-kanan">${tandaSinkron()}<button type="button" class="tbl-ikon hanya-hp" data-aksi="cari" aria-label="Cari">${ikon('cari', 22)}</button><span class="hanya-hp">${lonceng}</span><a href="#/pengaturan" class="tbl-ikon avatar hanya-hp" aria-label="Pengaturan">${huruf()}</a><button type="button" class="tbl utama hanya-laptop" data-aksi="tangkap">${ikon('tambah', 18)} Tangkap Peluang</button></div></div>`);
  gambarUlang($('bawah'), html`<nav class="bawah" aria-label="Menu utama">${tautan(0, 'bawah-tautan')}</nav><button type="button" class="apung" data-aksi="tangkap" aria-label="Tangkap peluang">${ikon('tambah', 26)}</button>`);
}

// ---- Router
let halaman = null, lepasHal = null;
async function arahkan() {
  const [h, q] = location.hash.replace(/^#\/?/, '').split('?'), [nama, ...arg] = h.split('/').map(decodeURIComponent);
  if (nama === 'tangkap') { history.replaceState(null, '', '#/hari-ini'); await arahkan(); if (masukkah()) tangkap(); return; }
  if (h === 'isi') { history.replaceState(null, '', '#/' + [kini.nama, ...kini.arg].filter(Boolean).join('/')); $('isi').focus(); return; }
  if (!HAL[nama] || (nama && nama !== 'darurat' && !masukkah())) { history.replaceState(null, '', '#/'); return arahkan(); }
  const pindah = kini.nama !== nama || kini.arg[0] !== arg[0], [judul, muat] = HAL[nama], m = await muat();
  if (halaman !== m && lepasHal) { lepasHal(); lepasHal = null; }
  const baru = halaman !== m; halaman = m; kini = { nama, arg, q: new URLSearchParams(q || '') };
  document.title = (judul === 'Beranda' ? '' : judul + ' · ') + 'GROW UP';
  bingkai();
  if (pindah) { const i = $('isi'); i.classList.remove('masuk'); void i.offsetWidth; i.classList.add('masuk'); }
  gambar(true); if (baru && m.pasang) lepasHal = m.pasang($('isi'), kini) || null;
  if (pindah && siap) { scrollTo(0, 0); $('isi').focus({ preventScroll: true }); }
}
export function gambar(awal) {
  if (!halaman) return; const i = $('isi');
  if (!S.status.siap && masukkah() && !['', 'darurat', 'pengaturan'].includes(kini.nama)) { pasang(i, S.status.galat ? html`<div class="kosong tengah"><h1>Data belum bisa dimuat</h1><p>${S.status.galat}</p><button type="button" class="tbl utama" data-aksi="segarkan">${ikon('segar')} Coba lagi</button></div>` : html`<div class="muat-awal" role="status"><p>Mengambil data dari Google Sheets…</p><i></i><i></i><i></i></div>`); return; }
  if (halaman.gambar) halaman.gambar(i, kini, awal); else gambarUlang(i, halaman.isi(kini));
}
let siap = false;
addEventListener('hashchange', arahkan);
S.dengar(j => { if (!siap) return; if (j === 'data' && masukkah() && S.status.siap) localStorage.setItem('gu.buka', S.atur('buka_ke', 'beranda')); bingkai(); if (j === 'data') gambar(); else if (halaman && halaman.status) halaman.status(); else if (!S.status.siap) gambar(); });

// ---- Masuk dan keluar
let klien = null;
const muatGsi = () => window.google && google.accounts ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.onload = ok; s.onerror = () => { s.remove(); no(new Error('Layanan masuk Google tidak bisa dimuat. Periksa koneksi atau pemblokir iklan.')); }; document.head.append(s); });
export async function masuk() {
  if (masukkah()) return pergi('#/hari-ini');
  const d = buka({ judul: 'Masuk ke GROW UP', isi: html`<p>Aplikasi ini hanya untuk pemiliknya. Pakai akun Google yang memasang GROW UP.</p><div id="gsi" class="gsi"><p class="redup" role="status">Menyiapkan tombol Google…</p></div><p class="redup kecil">Akun lain akan ditolak oleh server.</p>` });
  const w = d.el.querySelector('#gsi'), gagal = t => pasang(w, html`<p class="kotak-awas" role="alert">${ikon('awas')}<span>${t}</span></p>`);
  if (!terkonfigurasi()) return gagal('Alamat backend belum diisi. Tempel URL Web App di js/config.js, lalu unggah ulang.');
  try {
    const [c] = await Promise.all([klien ? { googleClientId: klien } : api('auth.config'), muatGsi()]);
    if (!c.googleClientId) return pasang(w, html`<p class="kotak-awas" role="alert">${ikon('awas')}<span>Client ID Google belum diisi. Masuk lewat <a href="#/darurat" data-tutup>akses darurat</a>, lalu isi di Pengaturan, bagian Keamanan.</span></p>`);
    klien = c.googleClientId; pasang(w, '');
    google.accounts.id.initialize({ client_id: klien, callback: r => terimaGoogle(r, w, d), ux_mode: 'popup', cancel_on_tap_outside: true });
    google.accounts.id.renderButton(w, { type: 'standard', theme: gelap() ? 'filled_black' : 'filled_blue', size: 'large', shape: 'pill', text: 'signin_with', locale: 'id', width: Math.min(320, w.clientWidth || 300) });
  } catch (e) { gagal(e.message); }
}
async function terimaGoogle(r, w, d) {
  pasang(w, html`<p role="status">Memeriksa akun…</p>`);
  try { await terima(await api('auth.google', { idToken: r.credential, asal: location.origin + location.pathname })); d.tutup(); }
  catch (e) { pasang(w, html`<p class="kotak-awas" role="alert">${ikon('awas')}<span>${e.message}</span></p><button type="button" class="tbl" data-tutup data-aksi="masuk">Coba akun lain</button>`); }
}
export async function terima(r) {
  localStorage.setItem('gu.token', r.token); localStorage.setItem('gu.profil', JSON.stringify(r.profil)); S.kabariTabLain('ubah');
  if (location.hash === '#/' || !location.hash) { bingkai(); gambar(true); } else pergi('#/');
  await S.sinkronkan(); if (r.profil.nama && !S.atur('nama_panggilan') && S.status.siap) S.simpanAtur('nama_panggilan', r.profil.nama);
}
async function bersih(pesan) {
  localStorage.removeItem('gu.token'); localStorage.removeItem('gu.profil'); localStorage.removeItem('gu.buka'); await S.bersihkan(); S.kabariTabLain('keluar');
  if (window.google && google.accounts) google.accounts.id.disableAutoSelect();
  document.querySelectorAll('dialog[open]').forEach(d => { const k = $('kabar'); if (d.contains(k)) document.body.append(k); d.close(); d.remove(); });
  if (location.hash === '#/') { bingkai(); gambar(true); } else pergi('#/'); if (pesan) kabar(pesan);
}
export async function keluar(semua) {
  if (S.status.sisa) { const { tanya } = await import('./ui.js'); if (!await tanya({ judul: 'Ada perubahan yang belum terkirim', teks: `${S.status.sisa} perubahan masih menunggu koneksi dan akan hilang bila Anda keluar sekarang.`, ya: 'Tetap keluar', bahaya: true })) return; }
  try { await api('auth.keluar', { semua }); } catch (e) { if (semua) { kabar('Belum bisa mengeluarkan semua perangkat: ' + e.message, { jenis: 'galat' }); return; } }
  await bersih(semua ? 'Semua perangkat sudah dikeluarkan.' : 'Anda sudah keluar. Data di perangkat ini dihapus.');
}
// Sesi habis: data yang belum terkirim tetap disimpan sampai masuk lagi.
let sudahKabar = false;
saatSesiHabis(() => { localStorage.removeItem('gu.token'); if (sudahKabar) return; sudahKabar = true; setTimeout(() => { sudahKabar = false; }, 4000); if (location.hash === '#/') { bingkai(); gambar(true); } else pergi('#/'); kabar('Sesi berakhir. Masuk lagi untuk melanjutkan.', { jenis: 'awas', tombol: 'Masuk', fn: masuk }); });

aksi({ masuk, tema: d => tema(d.t), gantiTema: () => tema(gelap() ? 'terang' : 'gelap'), segarkan: async () => { try { await S.sinkronkan({ segar: true, lempar: true }); kabar('Data sudah yang terbaru.'); } catch (e) { kabar(e.message, { jenis: 'galat' }); } } });

// ---- PWA
let pasangApp = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); pasangApp = e; document.dispatchEvent(new Event('bisa-pasang')); });
export const bisaPasang = () => !!pasangApp;
export const pasangSekarang = async () => { if (!pasangApp) return; pasangApp.prompt(); await pasangApp.userChoice; pasangApp = null; gambar(); };
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  let memuat = false; const dulu = navigator.serviceWorker.controller;
  navigator.serviceWorker.register('./sw.js').then(r => { const tawar = w => kabar('Versi baru sudah siap.', { tombol: 'Muat ulang', lama: 15000, fn: () => w.postMessage('pakai') }); if (r.waiting && dulu) tawar(r.waiting); r.addEventListener('updatefound', () => { const w = r.installing; w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) tawar(w); }); }); }).catch(e => console.warn('Service worker', e));
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (dulu && !memuat) { memuat = true; location.reload(); } });
  navigator.serviceWorker.addEventListener('message', e => { if (e.data === 'config-baru') location.reload(); });
}

// ---- Mulai
(async function mulai() {
  const bagi = new URLSearchParams(location.search), teks = ['bagi_url', 'bagi_teks'].map(k => bagi.get(k)).filter(Boolean).join('\n'), judulBagi = bagi.get('bagi_judul');
  if (location.search) history.replaceState(null, '', location.pathname + location.hash);
  await S.muatLokal();
  if (masukkah() && !location.hash && localStorage.getItem('gu.buka') === 'dashboard') history.replaceState(null, '', '#/hari-ini');
  await arahkan(); siap = true;
  if (masukkah()) { S.sinkronkan(); if (teks || judulBagi) tangkap({ isi: teks, judul: teks.includes(judulBagi) ? '' : judulBagi || '' }); }
  // Halaman lain disiapkan saat perangkat senggang supaya pindah menu tidak menunggu.
  (window.requestIdleCallback || (f => setTimeout(f, 800)))(() => { if (masukkah()) Object.values(HAL).forEach(h => h[1]()); });
  let hari = tglWib(Date.now()); setInterval(() => { const h = tglWib(Date.now()); if (h !== hari) { hari = h; } if (!document.querySelector('dialog[open]') && document.visibilityState === 'visible') { bingkai(); if (['hari-ini', ''].includes(kini.nama) && !document.activeElement.closest('input,select,textarea')) gambar(); } }, 60000);
})();
