import { html, tgl, tglWib, sapaan, namaBulan, tambahBulan, kurangiGerak } from '../util.js';
import { ikon } from '../ikon.js';
import * as S from '../simpan.js';
import * as L from '../logika.js';
import { aksi, cincin, pasang as tulis } from '../ui.js';
import { ketPengingat, tombolPengingat, IKON_JENIS } from '../lembar.js';
import { gambar as ulang, gelap, masukkah, panggilan } from '../app.js';

const UMUM = [['Temukan', 'Tangkap peluang belajar sebelum terlewat', 'jelajah', 'Tempel tautan atau foto poster saat melihatnya. Judul dan rinciannya boleh menyusul, batas daftarnya diingatkan.'],
  ['Pelajari', 'Kelola jadwal, akses, dan tugas pelatihan', 'belajar', 'Satu pelatihan, satu halaman: tautan Zoom, sesi, tugas, biaya, dan sertifikat.'],
  ['Praktikkan', 'Fokus satu skill setiap bulan', 'tumbuh', 'Empat pekan: pahami, latihan, bangun karya, lalu uji. Bagian ini hadir di Rilis 2.'],
  ['Simpan karya', 'Kumpulkan sertifikat dan bukti nyata', 'brankas', 'Modul ajar, video praktik, dan sertifikat tersimpan privat di Google Drive.']];
const TAHAP = [['Jelajah', 'Info pelatihan dari Instagram, grup, dan poster masuk ke satu Inbox.', 'Tautan yang sama tidak tersimpan dua kali tanpa Anda pilih.', [250, 300, 1.35]], ['Belajar', 'Jadwal, akses kelas, tugas, dan biaya berada di halaman pelatihannya.', 'Dua sesi yang bertumpuk langsung diberi tanda.', [600, 330, 1.7]], ['Tumbuh', 'Satu skill per bulan, dilatih sampai menjadi karya.', 'Segera hadir di Rilis 2.', [900, 240, 1.75]], ['Brankas', 'Sertifikat dan karya terkumpul sebagai bukti belajar.', 'Laporannya bisa diunduh sebagai Excel atau PDF.', [860, 40, 1.9]]];
const st = { buka: null, disentuh: false };
let ctx = null, dulu = -1;

aksi({
  langkah: d => { st.disentuh = true; st.buka = st.buka === d.k ? null : d.k; segar(); },
  mulaiLangkah: () => { const r = data().utama.find(x => x.status !== 'selesai'); if (!r) return; st.disentuh = true; st.buka = r.lembar + r.id; segar(); const e = document.querySelector(`[data-k="${CSS.escape(st.buka)}"]`); if (e) { e.scrollIntoView({ block: 'center', behavior: kurangiGerak() ? 'auto' : 'smooth' }); e.focus({ preventScroll: true }); } },
  gulirKe: d => { const e = document.getElementById(d.ke); e.scrollIntoView({ behavior: kurangiGerak() ? 'auto' : 'smooth' }); e.focus({ preventScroll: true }); }
});
const data = () => L.pengingat(S.H(), Date.now());
const siapLihat = () => masukkah() && S.status.siap;

// ---------------- Hero
function kepalaTeks(P) {
  if (!masukkah()) return html`<p class="kecil-atas">Ruang belajar pribadi</p><h1>Tumbuh <span class="utuh">pelan-pelan,</span> tapi <span class="utuh"><em>nyata</em>.</span></h1><p>Simpan peluang belajar, selesaikan kewajiban, dan kumpulkan karya di satu tempat.</p><div class="deret"><button type="button" class="tbl utama" data-aksi="masuk">${ikon('masuk')} Masuk dengan Google</button><button type="button" class="tbl" data-aksi="gulirKe" data-ke="tentang">Lihat caranya</button></div>`;
  const nama = panggilan(), sapa = html`<span class="utuh">${sapaan(Date.now())}${nama && ','}</span>${nama && ' ' + nama}.`, sisa = P.utama.filter(r => r.status !== 'selesai').length, dash = html`<a class="tbl" href="#/hari-ini">${ikon('hariini')} Buka Dashboard</a>`, tg = html`<p class="kecil-atas">${tgl(tglWib(Date.now()), 'penuh')}</p>`;
  if (!S.status.siap) return html`${tg}<h1 class="sapa">${sapa}</h1><p role="status">${S.status.galat || 'Mengambil data dari Google Sheets…'}</p><div class="deret">${dash}</div>`;
  if (!P.utama.length) return html`${tg}<h1 class="sapa">${sapa} Hari ini <em>lapang</em>.</h1><p>Tidak ada sesi atau tenggat dekat. Waktu yang baik untuk melihat peluang baru.</p><div class="deret"><button type="button" class="tbl utama" data-aksi="tambahTugas">${ikon('tambah')} Tambah agenda</button><a class="tbl" href="#/jelajah">Review peluang</a>${dash}</div>`;
  if (!sisa) return html`${tg}<h1 class="sapa">${sapa} Semua langkah hari ini <em>selesai</em>.</h1><p>${P.utama.length} langkah beres${P.lain ? `, masih ada ${P.lain} yang bisa dicicil` : '. Sisanya bisa menunggu besok'}.</p><div class="deret">${dash}</div>`;
  return html`${tg}<h1 class="sapa">${sapa} <span class="utuh">Ada <em>${sisa} langkah</em></span> hari ini.</h1><p>${sisa === P.utama.length ? 'Mulai dari yang paling dekat waktunya.' : `${P.utama.length - sisa} sudah beres.`}</p><div class="deret"><button type="button" class="tbl utama" data-aksi="mulaiLangkah">${sisa === P.utama.length ? 'Mulai langkah pertama' : 'Lanjut ke langkah berikutnya'}</button>${dash}</div>`;
}
function kartu(P) {
  if (!masukkah()) return html`<ol style="--n:4">${UMUM.map((u, i) => { const k = 'u' + i, b = st.buka === k; return html`<li class="umum" style="--i:${i}"><div class="langkah"><button type="button" data-aksi="langkah" data-k="${k}" data-fk="${k}" aria-expanded="${b}"><span class="teks-l"><b>${u[0]}</b><small>${u[1]}</small></span><span class="panah">${ikon('cbawah', 18)}</span></button>${b && html`<div class="isi-l"><p>${u[3]}</p><div><button type="button" class="tbl utama" data-aksi="masuk">Masuk dengan Google</button></div></div>`}</div><span class="manik">${ikon(u[2], 22)}</span></li>`; })}</ol>`;
  if (!siapLihat() || !P.utama.length) return '';
  const T = { selesai: 'Selesai. ', terlambat: 'Terlambat. ', berjalan: 'Sedang berjalan. ', belum: '' };
  return html`<ol style="--n:${Math.max(3, P.utama.length)}">${P.utama.map((r, i) => {
    const k = r.lembar + r.id, b = st.buka === k, pel = r.jenis === 'sesi' && S.satu('Pelatihan', r.data.pelatihan_id), pr = pel && L.progres(S.H().Tugas.filter(t => t.sumber_id === pel.id)), induk = r.jenis === 'tugas' && r.data.sumber_id && (S.satu('Pelatihan', r.data.sumber_id) || {}).judul;
    return html`<li class="${r.status}" style="--i:${i}"><div class="langkah"><button type="button" data-aksi="langkah" data-k="${k}" data-fk="${k}" aria-expanded="${b}"><span class="teks-l"><b>${r.judul}</b><small>${!ketPengingat(r).startsWith('Selesai') && T[r.status]}${ketPengingat(r)}</small></span><span class="panah">${ikon('cbawah', 18)}</span></button>${b && html`<div class="isi-l">${(pel || induk || (r.data.catatan && r.jenis === 'tugas')) && html`<p>${pel ? pel.judul : induk}${pr && html`. Checklist ${pr.n} dari ${pr.total}.`}${r.jenis === 'tugas' && r.data.catatan && html` ${r.data.catatan}`}</p>`}<div class="deret">${tombolPengingat(r, 'kecil')}</div></div>`}</div>
      <span class="manik">${r.status === 'berjalan' && cincin(pr ? pr.n : 1, pr ? pr.total : 2, 46)}${r.status === 'selesai' ? ikon('centang', 22) : r.status === 'terlambat' ? ikon('awas', 22) : ikon(IKON_JENIS[r.jenis], 20)}</span></li>`; })}</ol>${P.lain > 0 && html`<a class="tbl lagi" href="#/tugas">+${P.lain} lainnya</a>`}`;
}

// ---------------- Bagian gulir
const judul = t => html`${t.split(' ').map((k, i) => html`${i > 0 && ' '}<span class="kata"><span>${k}</span></span>`)}`;
function angka() {
  if (!siapLihat()) return html`<h2>${judul('Yang dihitung hanya yang nyata')}</h2><ul class="tangga"><li><b class="tulisan">Tepat waktu</b><p>Tugas yang selesai sebelum tenggat, dibanding semua yang sudah jatuh tempo.</p></li><li><b class="tulisan">Jam belajar</b><p>Diambil dari sesi yang benar-benar dihadiri.</p></li><li><b class="tulisan">Karya selesai</b><p>Satu karya dihitung sekali, walau berasal dari banyak pelatihan.</p></li></ul>`;
  const H = S.H(), kini = Date.now(), b = tglWib(kini).slice(0, 7), t = L.tepatWaktu(H, b, kini), j = L.jamBelajar(H, b).menit, k = L.karyaSelesai(H, b).length;
  const isi = [t.total && [t.n, 'tugas tepat waktu dari ' + t.total + ' yang jatuh tempo'], j && [Math.round(j / 6) / 10, 'jam belajar dari sesi yang dihadiri'], k && [k, 'karya selesai']].filter(Boolean);
  return isi.length ? html`<h2>${judul(namaBulan(b).split(' ')[0] + ' sejauh ini')}</h2><ul class="tangga">${isi.map(([n, l]) => html`<li><b data-angka="${n}">${n.toLocaleString('id-ID')}</b><p>${l}</p></li>`)}</ul>` : '';
}
function pamer() {
  if (!siapLihat()) return html`<h2 class="raksasa"><span>Bukti </span><span>nyata</span></h2><div class="pamer-kartu"><div class="muka" style="background-image:url(./img/perjalanan-${gelap() ? 'malam' : 'siang'}.webp)"></div><h3>Karya menggantikan daftar hadir</h3><p>Sertifikat dan hasil kerja Anda tampil di sini setelah masuk.</p></div>`;
  const H = S.H(), a = [...H.Bukti.filter(b => b.status === 'Selesai').map(b => [b.judul, b.tanggal, b.file_id, b.jenis]), ...H.Pelatihan.filter(p => p.status_sertifikat === 'Diterima').map(p => ['Sertifikat ' + p.judul, p.tanggal_terbit || p.diubah.slice(0, 10), p.sertifikat_file_id, 'Sertifikat'])].sort((x, y) => x[1] < y[1] ? 1 : -1)[0];
  if (!a) return ''; const g = S.gambarMini(a[2]);
  return html`<h2 class="raksasa"><span>Karya </span><span>terbaru</span></h2><div class="pamer-kartu"><div class="muka">${g ? html`<img src="${g}" alt="" width="308" height="231">` : ikon(a[3] === 'Sertifikat' ? 'sertifikat' : 'berkas', 64)}</div><h3>${a[0]}</h3><p>${tgl(a[1])}</p><a class="tbl" href="#/brankas" style="width:100%">Buka Brankas</a></div>`;
}
function waktu() {
  const kini = tglWib(Date.now()).slice(0, 7), ada = siapLihat(), H = ada && S.H(), bln = [...Array(6)].map((_, i) => tambahBulan(kini, i - 5)), n = bln.map(b => ada ? L.karyaSelesai(H, b).length : 0);
  if (ada && !n.some(Boolean)) return '';
  const pt = [[70, 236], [250, 190], [430, 206], [610, 138], [790, 152], [970, 70]], gar = 'M70 236C130 236 190 190 250 190S370 206 430 206 550 138 610 138 730 152 790 152 910 70 970 70';
  return html`<h2>${judul(ada ? 'Enam bulan perjalanan' : 'Satu titik untuk setiap bulan')}</h2>${!ada && html`<p class="redup" style="margin-top:12px;max-width:44ch">Titik menyala bila bulan itu menghasilkan karya. Bulan yang sepi tetap tercatat, tanpa dihakimi.</p>`}<div><svg viewBox="0 0 1040 330" role="img" aria-label="${ada ? bln.map((b, i) => `${namaBulan(b)}: ${n[i]} karya`).join(', ') : 'Ilustrasi garis waktu enam bulan'}"><path class="bukit" d="${gar}L1040 60V292H0V252Z" opacity=".55"/><path class="lintas" d="${gar}"/>${pt.map(([x, y], i) => html`<g class="titik ${n[i] > 0 && 'menyala'}"><circle cx="${x}" cy="${y}" r="${n[i] ? 13 : 9}"/>${ada && n[i] > 0 && html`<text class="n" x="${x}" y="${y - 26}" text-anchor="middle">${n[i]}</text>`}${ada && html`<text x="${x}" y="320" text-anchor="middle">${namaBulan(bln[i]).slice(0, 3)}</text>`}</g>`)}</svg></div>`;
}

export function isi() {
  const P = siapLihat() ? data() : { utama: [], lain: 0 }, w = gelap() ? 'malam' : 'siang', m = masukkah(), hp = innerWidth < 900; st.hp = hp;
  if (!st.disentuh && siapLihat()) { const r = P.utama.find(x => x.status !== 'selesai'); st.buka = r ? r.lembar + r.id : null; }
  return html`<link rel="stylesheet" href="./css/beranda.css">
  <header class="b-atas"><a href="#/" class="merek">${ikon('logo', 30)}<b>GROW UP</b></a><div class="deret"><button type="button" class="tbl-tautan" data-aksi="gulirKe" data-ke="tentang">Tentang</button><button type="button" class="tbl-ikon" data-aksi="gantiTema" aria-label="${gelap() ? 'Pakai mode terang' : 'Pakai mode gelap'}">${ikon(gelap() ? 'matahari' : 'bulan', 22)}</button>${m ? html`<button type="button" class="tbl-ikon" data-aksi="notifikasi" aria-label="Pengingat">${ikon('lonceng', 22)}</button><a class="tbl-ikon avatar" href="#/pengaturan" aria-label="Pengaturan">${(panggilan() || 'G')[0].toUpperCase()}</a>` : html`<button type="button" class="tbl" data-aksi="masuk">Masuk</button>`}</div></header>
  <section class="hero" id="hero"><div class="kanvas" aria-hidden="true">${hp ? html`<img class="hp" src="./img/hero-hp-${w}.webp" alt="" width="760" height="768" fetchpriority="high">` : html`<img class="langit" src="./img/langit-${w}.webp" alt="" width="1376" height="768"><div class="surya"></div><img class="darat" src="./img/darat-${w}.webp" alt="" width="1376" height="768" fetchpriority="high"><img class="depan" src="./img/depan-${w}.webp" alt="" width="1376" height="768">`}</div>
    <div class="hero-teks" id="h-teks">${kepalaTeks(P)}</div><nav class="jalur" id="jalur" aria-label="${m ? 'Jalur hari ini' : 'Cara GROW UP bekerja'}">${kartu(P)}</nav><img class="pejalan" id="pejalan" src="./img/pejalan.webp" alt="" width="300" height="432"></section>
  <div id="b-angka">${bungkus('bagian', angka())}</div>
  <section class="berjalan-teks" aria-label="Temukan, pelajari, praktikkan, simpan karya"><p aria-hidden="true"><span>Temukan. </span><span>Pelajari. </span><span>Praktikkan. </span><span>Simpan karya.</span></p></section>
  <section class="tahan" id="tentang" tabindex="-1" aria-label="Tentang GROW UP"><div class="tahan-isi"><ol>${TAHAP.map((t, i) => html`<li class="tahap ${i === 0 && 'kini'}"><h3>${t[0]}</h3><p>${t[1]}</p><p class="redup">${t[2]}</p></li>`)}</ol><div class="kamera" aria-hidden="true"><img src="./img/perjalanan-${w}.webp" alt="" width="1376" height="768" loading="lazy"></div></div><div class="tahan-titik" aria-hidden="true">${TAHAP.map((_, i) => html`<i class="${i === 0 && 'kini'}"></i>`)}</div></section>
  <div id="b-pamer">${bungkus('bagian pamer', pamer())}</div><div id="b-waktu">${bungkus('bagian waktu', waktu())}</div>
  <section class="bagian penutup"><h2>${judul(m ? 'Lanjutkan di Dashboard' : 'Semua agenda dalam satu layar')}</h2><p>${m ? 'Agenda, tugas, dan peluang hari ini sudah menunggu.' : 'Masuk untuk membuka Dashboard Anda.'}</p><div class="panggung"><button type="button" data-aksi="${m ? 'keDash' : 'masuk'}" aria-label="${m ? 'Buka Dashboard' : 'Masuk dan buka Dashboard'}"><img src="./img/pratinjau-${w}.webp" alt="Tampilan Dashboard" width="1200" height="750" loading="lazy"></button><small>Gambar memakai data contoh.</small></div></section>
  <footer class="b-kaki"><span>GROW UP, ruang belajar pribadi</span><span>Data tersimpan di Google Sheets dan Drive milik pemilik.</span></footer>
  ${m ? html`<a class="tbl utama b-lekat" href="#/hari-ini">${ikon('hariini')} Buka Dashboard</a>` : html`<button type="button" class="tbl utama b-lekat" data-aksi="masuk">${ikon('masuk')} Masuk</button>`}`;
}
aksi({ keDash: () => { location.hash = '#/hari-ini'; } });
const bungkus = (k, x) => x && html`<section class="${k}">${x}</section>`;

// ---------------- Penempatan jalur dan karakter
function tata(langsung) {
  const hero = document.getElementById('hero'), j = document.getElementById('jalur'), p = document.getElementById('pejalan'); if (!hero) return;
  if (innerWidth >= 900) { const K = hero.querySelector('.kanvas'), t = hero.offsetHeight; K.style.width = Math.max(hero.offsetWidth, t * 1376 / 768) + 'px'; } else hero.querySelector('.kanvas').style.width = '';
  const li = [...j.querySelectorAll('li')], R = hero.getBoundingClientRect(), J = j.getBoundingClientRect(), hp = innerWidth < 900, beres = li.filter(x => x.classList.contains('selesai')).length; let k = li.findIndex(x => !x.classList.contains('selesai')); if (k < 0) k = li.length;
  hero.classList.toggle('penuh', li.length > 0 && beres === li.length && masukkah());
  // Garis jalur: satu ruas per pasangan kartu, terisi bila kartu bawahnya selesai.
  let s = j.querySelector('svg.garis'); if (!s) { s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('class', 'garis'); s.setAttribute('aria-hidden', 'true'); j.prepend(s); }
  const t = li.map(x => { const m = x.querySelector('.manik').getBoundingClientRect(); return [m.left + 23 - J.left, m.top + 23 - J.top, x.classList.contains('selesai')]; });
  const ruas = t.slice(1).map((b, i) => { const a = t[i], dy = b[1] - a[1], g = hp ? (i % 2 ? 26 : -26) : -34; return [`M${a[0]} ${a[1]}C${a[0] + g} ${a[1] + dy * .45} ${b[0] + g} ${b[1] - dy * .45} ${b[0]} ${b[1]}`, a[2]]; });
  if (!hp && t.length) { const c = hero.querySelector('.surya').getBoundingClientRect(), a = t[t.length - 1], sx = c.left + c.width / 2 - J.left, sy = c.top + c.height / 2 - J.top; ruas.push([`M${a[0]} ${a[1]}C${a[0] - 40} ${a[1] - 70} ${sx + 60} ${sy + 60} ${sx} ${sy}`, a[2]]); }
  const lama = s.querySelectorAll('.isi-garis'); if (lama.length !== ruas.length) s.innerHTML = ruas.map(() => '<path class="rel-garis"/><path class="isi-garis" pathLength="1"/>').join('');
  s.querySelectorAll('.rel-garis').forEach((e, i) => e.setAttribute('d', ruas[i][0])); s.querySelectorAll('.isi-garis').forEach((e, i) => { e.setAttribute('d', ruas[i][0]); if (ruas[i][1]) requestAnimationFrame(() => e.classList.add('jadi')); else e.classList.remove('jadi'); });
  // Matahari naik sedikit demi sedikit setiap langkah selesai.
  const surya = hero.querySelector('.surya'); if (surya) surya.style.transform = masukkah() && li.length ? `translateY(${-130 * beres / li.length}%)` : '';
  // Karakter: di bukit sebelum mulai, lalu berpijak di kartu yang sudah selesai.
  const lebar = p.offsetWidth, tinggi = lebar * 1.44; let x, y, sk;
  if (hp) { const a = li[Math.min(k, li.length - 1)]; if (a && k > 0) { const b = a.getBoundingClientRect(); x = b.right - R.left - lebar * .86; y = b.top - R.top - tinggi + 5; sk = .56; } else { x = innerWidth - lebar - 34; y = (li[0] ? li[0].getBoundingClientRect().top - R.top : 470) - tinggi + 5; sk = .92; } }
  else if (k === 0 || !li.length) { const K = hero.querySelector('.kanvas').getBoundingClientRect(); const px = li.length ? .475 : .56; x = K.left - R.left + K.width * px - lebar / 2; if (li.length) x = Math.min(x, t[0][0] + J.left - R.left - 46 - lebar); y = K.top - R.top + K.height * .815 - tinggi; sk = 1; }
  else { const b = li[k - 1].querySelector('.langkah').getBoundingClientRect(); x = b.left - R.left + (k === li.length ? 60 : 34) - lebar / 2; y = b.top - R.top - tinggi + 4; sk = .62; }
  if (langsung) p.style.transition = 'none'; p.style.translate = `${x}px ${y}px`; p.style.scale = sk; if (langsung) { void p.offsetWidth; p.style.transition = ''; }
  if (!langsung && dulu >= 0 && dulu !== k && !kurangiGerak()) { p.classList.remove('jalan'); void p.offsetWidth; p.classList.add('jalan'); } dulu = k;
}
/** Perbarui bagian yang berubah saja, supaya animasi gulir tidak mulai dari awal. */
function segar() {
  const h = document.getElementById('h-teks'); if (!h) return ulang(true);
  const P = siapLihat() ? data() : { utama: [], lain: 0 }, j = document.getElementById('jalur'), f = document.activeElement, k = f && f.dataset && f.dataset.fk, tombol = f && j.contains(f) && !k;
  if (siapLihat() && !st.disentuh) { const r = P.utama.find(x => x.status !== 'selesai'); st.buka = r ? r.lembar + r.id : null; }
  if (siapLihat() && st.buka && (P.utama.find(r => r.lembar + r.id === st.buka) || {}).status === 'selesai') { const r = P.utama.find(x => x.status !== 'selesai'); st.buka = r ? r.lembar + r.id : null; }
  tulis(h, kepalaTeks(P)); const s = j.querySelector('svg.garis'); if (s) s.remove(); tulis(j, kartu(P)); if (s) j.prepend(s);
  if (k) { const b = j.querySelector(`[data-fk="${CSS.escape(k)}"]`); if (b) b.focus({ preventScroll: true }); } else if (tombol) { const b = j.querySelector('[aria-expanded=true]') || j.querySelector('button'); if (b) b.focus({ preventScroll: true }); }
  tata(false);
}

export function gambar(el, k, awal) {
  if (awal || !document.getElementById('hero') || el.dataset.masuk !== String(siapLihat())) { const y = el.dataset.masuk === String(siapLihat()) ? scrollY : 0; lepasGerak(); if (el.dataset.masuk !== String(siapLihat())) st.disentuh = false; tulis(el, isi()); el.dataset.masuk = String(siapLihat()); dulu = -1; const css = el.querySelector('link'); const go = () => { tata(true); gerak(el); if (y) scrollTo(0, y); }; css.sheet ? go() : css.addEventListener('load', go, { once: true }); return; }
  segar(); [['b-angka', 'bagian', angka], ['b-pamer', 'bagian pamer', pamer], ['b-waktu', 'bagian waktu', waktu]].forEach(([id, kls, fn]) => { const e = document.getElementById(id), x = String(bungkus(kls, fn()) || ''); if (e.dataset.isi !== undefined ? e.dataset.isi !== x : e.innerHTML !== x) { e.dataset.isi = x; e.innerHTML = x; } }); if (window.ScrollTrigger) ScrollTrigger.refresh();
}
export function status() { if (!S.status.siap) segar(); }
export function pasang(el) {
  st.disentuh = false; const o = new ResizeObserver(() => { if ((innerWidth < 900) !== st.hp) ulang(true); else { tata(true); clearTimeout(st.jam); st.jam = setTimeout(() => window.ScrollTrigger && ScrollTrigger.refresh(), 180); } }), h = () => ulang(true), g = () => { const b = el.querySelector('.b-lekat'); if (b) b.classList.toggle('tampak', scrollY > innerHeight * .8); };
  o.observe(document.body); document.addEventListener('tema', h); addEventListener('scroll', g, { passive: true });
  return () => { o.disconnect(); document.removeEventListener('tema', h); removeEventListener('scroll', g); lepasGerak(); delete el.dataset.masuk; };
}

// ---------------- Gerak saat digulir (GSAP hanya dimuat di Beranda)
const skrip = s => new Promise((ok, no) => { const e = document.createElement('script'); e.src = s; e.onload = ok; e.onerror = no; document.head.append(e); });
function lepasGerak() { if (ctx) { ctx.revert(); ctx = null; } }
let gsapSiap = null;
async function gerak(el) {
  if (kurangiGerak()) return;
  try { await (gsapSiap = gsapSiap || skrip('./js/vendor/gsap.min.js').then(() => skrip('./js/vendor/ScrollTrigger.min.js'))); } catch { gsapSiap = null; return; } // tanpa GSAP semua isi tetap tampak
  if (!document.getElementById('hero') || ctx) return; const g = window.gsap, ST = window.ScrollTrigger; g.registerPlugin(ST); const lebar = innerWidth >= 900;
  ctx = g.context(() => {
    const hero = { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: true };
    if (lebar) { g.to('.langit', { yPercent: 20, ease: 'none', scrollTrigger: hero }); g.to('.darat', { yPercent: 8, ease: 'none', scrollTrigger: hero }); }
    el.querySelectorAll('.bagian h2:not(.raksasa)').forEach(h => g.from(h.querySelectorAll('.kata > span'), { yPercent: 115, stagger: .09, ease: 'power2.out', scrollTrigger: { trigger: h, start: 'top 92%', end: 'top 52%', scrub: .4 } }));
    el.querySelectorAll('[data-angka]').forEach(b => { const n = +b.dataset.angka, o = { v: 0 }; g.to(o, { v: n, ease: 'none', onUpdate: () => { b.textContent = (Number.isInteger(n) ? Math.round(o.v) : Math.round(o.v * 10) / 10).toLocaleString('id-ID'); }, scrollTrigger: { trigger: b, start: 'top 95%', end: 'top 58%', scrub: .3 } }); });
    g.from('.tangga > li', { y: 70, opacity: .25, stagger: .15, ease: 'none', scrollTrigger: { trigger: '.tangga', start: 'top 95%', end: 'top 50%', scrub: true } });
    g.to('.berjalan-teks p', { x: () => -(el.querySelector('.berjalan-teks p').offsetWidth - innerWidth * .82), ease: 'none', scrollTrigger: { trigger: '.berjalan-teks', start: 'top 92%', end: 'bottom 8%', scrub: true, invalidateOnRefresh: true } });
    if (lebar) {
      const T = el.querySelector('.tahan'), tahap = [...T.querySelectorAll('.tahap')], titik = [...T.querySelectorAll('.tahan-titik i')], im = T.querySelector('.kamera img'), kam = T.querySelector('.kamera'); T.classList.add('gerak');
      const pos = () => TAHAP.map(t => { const [x, y, z] = t[3], s = Math.max(z, kam.offsetHeight / 768 * 1.25, kam.offsetWidth / 1376 * 1.2); return { x: -Math.min(Math.max(0, x * s), 1376 * s - kam.offsetWidth), y: -Math.min(Math.max(0, y * s), 768 * s - kam.offsetHeight), scale: s }; });
      let A = pos(); g.set(im, A[0]); const tl = g.timeline({ scrollTrigger: { trigger: T, start: 'top top', end: 'bottom bottom', scrub: .5, onUpdate: s => { const i = Math.min(3, Math.floor(s.progress * 4)); tahap.forEach((e, n) => e.classList.toggle('kini', n === i)); titik.forEach((e, n) => e.classList.toggle('kini', n <= i)); } } }); A.slice(1).forEach(p => tl.to(im, { ...p, duration: 1, ease: 'sine.inOut' }));

    } else g.utils.toArray('.tahap').forEach(t => g.from(t, { y: 46, opacity: .2, ease: 'none', scrollTrigger: { trigger: t, start: 'top 96%', end: 'top 70%', scrub: true } }));
    if (el.querySelector('.pamer-kartu')) { g.fromTo('.pamer-kartu', { rotate: -13, y: 90 }, { rotate: 9, y: -50, ease: 'none', scrollTrigger: { trigger: '.pamer', start: 'top bottom', end: 'bottom top', scrub: true } }); g.fromTo('.raksasa span:first-child', { xPercent: -14 }, { xPercent: 10, ease: 'none', scrollTrigger: { trigger: '.pamer', start: 'top bottom', end: 'bottom top', scrub: true } }); g.fromTo('.raksasa span:last-child', { xPercent: 14 }, { xPercent: -10, ease: 'none', scrollTrigger: { trigger: '.pamer', start: 'top bottom', end: 'bottom top', scrub: true } }); }
    if (el.querySelector('.waktu svg')) g.from('.titik', { y: 46, opacity: 0, stagger: .3, ease: 'power1.out', scrollTrigger: { trigger: '.waktu svg', start: 'top 82%', end: 'top 30%', scrub: .3 } });
    g.fromTo('.panggung button', { rotateX: 38, scale: .9 }, { rotateX: 0, scale: 1, ease: 'none', scrollTrigger: { trigger: '.panggung', start: 'top 96%', end: 'top 28%', scrub: true } });
  }, el);
  ST.refresh();
}
