import { html, mentah, tgl, tglWib, relatif, jamWib, namaBulan, tambahBulan, tambahHari, HARI, hariDari } from '../util.js';
import { ikon } from '../ikon.js';
import * as S from '../simpan.js';
import * as L from '../logika.js';
import { aksi, gambarUlang, kosong, pilihan } from '../ui.js';
import { ketPengingat, tombolPengingat, IKON_JENIS } from '../lembar.js';
import { gelap, gambar as ulang } from '../app.js';

const st = { bulan: null, bidang: '', status: 'Aktif', hari: null, barusan: new Set() };
aksi({
  dbBulan: (d, el) => { st.bulan = el.value; ulang(); }, dbBidang: (d, el) => { st.bidang = el.value; ulang(); }, dbStatus: (d, el) => { st.status = el.value; ulang(); },
  dbHari: d => { st.hari = d.t; ulang(); }, dbSaring: (d, el) => { const s = document.querySelector('.saring'), b = s.classList.toggle('buka'); el.setAttribute('aria-expanded', b); },
  dbCek: (d, el) => { el.checked ? st.barusan.add(d.id) : st.barusan.delete(d.id); S.ubahTugas(d.id, el.checked ? 'Selesai' : 'Belum'); }
});

export function isi() {
  const kini = Date.now(), hari = tglWib(kini), H = S.H(), bln = st.bulan || hari.slice(0, 7), P = L.pengingat(H, kini);
  const katTugas = t => (H.pel.get(t.sumber_id) || H.plg.get(t.sumber_id) || {}).kategori_id, cocok = k => !st.bidang || k === st.bidang;
  const saringT = t => cocok(katTugas(t)), saringS = s => cocok((H.pel.get(s.pelatihan_id) || {}).kategori_id);
  const n = P.utama.filter(r => r.status === 'selesai').length, fokus = P.utama.find(r => r.status !== 'selesai');
  const buka = H.Tugas.filter(t => L.TUGAS_BUKA.includes(t.status)).length, tw = L.tepatWaktu(H, bln, kini, saringT);
  const agenda = L.sesiBerikut(H, kini, saringS)[0], karya = L.karyaSelesai(H, bln), sesiH = agenda && L.mulaiSesi(agenda), pel = agenda && H.pel.get(agenda.pelatihan_id), pr = pel && L.progres(H.Tugas.filter(t => t.sumber_id === pel.id));
  const pilihB = [...Array(12)].map((_, i) => tambahBulan(hari.slice(0, 7), 1 - i)).map(b => [b, namaBulan(b)]);
  const tugas = tugasTampil(H, kini, bln, saringT), baru = H.Peluang.filter(p => L.statusPeluang(p, kini) === 'Baru' && cocok(p.kategori_id)).sort((a, b) => (a.tenggat || '9') < (b.tenggat || '9') ? -1 : 1);
  const gbr = gelap() ? 'malam' : 'siang';
  return html`<div class="papan">
    <div class="papan-atas">
      <section class="bingkai" aria-labelledby="jdl-hari">
        <picture><source media="(max-width: 899px)" srcset="./img/dashboard-hp-${gbr}.webp"><img class="lukisan" src="./img/dashboard-${gbr}.webp" alt="" width="1288" height="680" fetchpriority="high"></picture><div class="tabir"></div>
        <a href="#/" class="merek hanya-hp-fleks">${ikon('logo', 24)}<b>GROW UP</b></a>
        <button type="button" class="tbl utama pil-tangkap hanya-laptop" data-aksi="tangkap">${ikon('tambah', 18)} Tangkap Peluang</button>
        <div class="pil-kanan"><button type="button" class="tbl-ikon padat" data-aksi="cari" aria-label="Cari">${ikon('cari')}</button><button type="button" class="tbl-ikon padat hanya-hp" data-aksi="notifikasi" aria-label="Pengingat">${ikon('lonceng')}</button><button type="button" class="tbl-ikon padat hanya-hp" data-aksi="dbSaring" aria-label="Filter" aria-expanded="false">${ikon('saring')}</button><a class="tbl padat hanya-laptop" href="#/tugas">Task Center <i class="hitung">${buka}</i></a></div>
        <div class="saring" role="group" aria-label="Filter Dashboard">
          <label><span>Periode</span>${pilihan('dbBulan', pilihB, bln, 'Periode')}</label><label><span>Bidang</span>${pilihan('dbBidang', [['', 'Semua'], ...S.kategori().map(k => [k.id, k.nama])], st.bidang, 'Bidang')}</label><label><span>Status</span>${pilihan('dbStatus', ['Aktif', 'Selesai', 'Semua'], st.status, 'Status tugas')}</label>
        </div>
        <div class="judul-hari"><p>${tgl(hari, 'penuh')}</p><h1 id="jdl-hari">${fokus ? html`Fokus hari ini: ${fokus.judul}` : P.utama.length ? 'Semua langkah hari ini selesai' : 'Hari ini lapang'}</h1><p>${fokus ? ketPengingat(fokus) : P.utama.length ? 'Sisanya bisa menunggu sampai besok.' : baru.length ? `${baru.length} peluang menunggu ditinjau.` : 'Belum ada sesi atau tenggat dekat.'}</p></div>
      </section>
      <section class="bulan-ini lekuk" aria-labelledby="jdl-bln"><header><h2 id="jdl-bln">${bln === hari.slice(0, 7) ? 'Bulan ini' : namaBulan(bln)}</h2><a class="tbl kecil" href="#/laporan">Laporan ${ikon('kanan', 16)}</a></header>
        <p class="angka-utama">${tw.persen === null ? html`<b>N/A</b><span>belum ada tugas jatuh tempo</span>` : html`<b>${tw.n}</b><span>dari ${tw.total} tugas tepat waktu</span>`}</p>
        ${karya.length ? html`<ul class="karya-mini">${karya.slice(0, 3).map(k => { const g = S.gambarMini(k.file_id); return html`<li><button type="button" data-aksi="bukaBukti" data-id="${k.id}" title="${k.judul}" aria-label="Buka ${k.judul}">${g ? html`<img src="${g}" alt="" width="52" height="52">` : ikon({ Video: 'video', Foto: 'gambar', Tautan: 'tautan', Sertifikat: 'sertifikat' }[k.jenis] || 'berkas', 22)}</button></li>`; })}<li class="redup">${karya.length} karya selesai</li></ul>` : html`<p class="redup">Belum ada karya selesai.</p>`}
      </section>
      <section class="agenda" aria-labelledby="jdl-agd"><div class="agenda-kaca">
        <p class="redup" id="jdl-agd">Agenda berikutnya</p>
        ${agenda ? html`<h2><a href="#/belajar/${agenda.pelatihan_id}/jadwal">${agenda.judul}</a></h2><p class="agenda-ket"><span>${ikon('jam', 17)} ${tglWib(sesiH) === hari ? 'Hari ini' : tgl(tglWib(sesiH), 'penuh')}, ${jamWib(sesiH)} WIB</span>${agenda.lokasi && html`<span>${ikon('lokasi', 17)} ${agenda.lokasi}</span>`}${pr && html`<span>${ikon('ceklis', 17)} ${pr.total - pr.n === 0 ? 'Checklist beres' : `Sisa ${pr.total - pr.n} dari ${pr.total} checklist`}</span>`}</p><div class="deret">${tombolPengingat({ lembar: 'Sesi', id: agenda.id, jenis: 'sesi', data: agenda, status: 'belum', waktu: sesiH })}</div>`
        : html`<h2>Belum ada sesi terjadwal</h2><p>Jadwal kelas dari pelatihan akan muncul di sini.</p><div class="deret"><a class="tbl utama" href="#/belajar">${ikon('belajar', 18)} Buka Belajar</a></div>`}
      </div><a href="#/" class="lencana-bulat" aria-label="${P.utama.length ? `${n} dari ${P.utama.length} langkah hari ini selesai. Buka jalur hari ini` : 'Buka jalur hari ini'}">${P.utama.length ? html`<b>${n}/${P.utama.length}</b><span>langkah</span>` : html`${ikon('matahari', 26)}<span>jalur</span>`}</a></section>
    </div>
    <section class="kartu k-tugas" aria-labelledby="jdl-tgs"><header><h2 id="jdl-tgs">${st.status === 'Aktif' ? 'Tiga tugas terpenting' : 'Tugas ' + namaBulan(bln)}</h2><a class="tbl kecil" href="#/tugas">Task Center</a></header>
      ${tugas.length ? html`<ul class="daftar">${tugas.map(t => barisTugas(t, H, kini))}</ul>` : kosong('', st.status === 'Aktif' ? 'Tidak ada tugas terbuka' : 'Tidak ada tugas pada bulan ini', 'Tugas dari pelatihan masuk otomatis. Yang lain bisa ditambah sendiri.', html`<button type="button" class="tbl" data-aksi="tambahTugas">${ikon('tambah', 18)} Tambah tugas</button>`)}</section>
    <section class="kartu k-peluang" aria-labelledby="jdl-plg"><header><h2 id="jdl-plg">Peluang menunggu review</h2>${baru.length > 0 && html`<span class="lencana hangat">${baru.length}</span>`}</header>
      ${baru.length ? html`<ul class="daftar">${baru.slice(0, 3).map(p => html`<li><button type="button" class="baris" data-aksi="bukaPeluang" data-id="${p.id}"><span class="baris-isi"><b>${p.judul || 'Tanpa judul'}</b><small>${p.tenggat ? 'Batas daftar: ' + relatif(p.tenggat, kini) : 'Tanpa batas daftar'}</small></span>${ikon('ckanan', 18)}</button></li>`)}</ul>${baru.length > 3 && html`<a href="#/jelajah" class="tbl kecil">Lihat ${baru.length - 3} lagi</a>`}` : kosong('', 'Inbox kosong', 'Tempel tautan atau foto poster begitu Anda melihatnya.', html`<button type="button" class="tbl" data-aksi="tangkap">${ikon('tambah', 18)} Tangkap peluang</button>`)}</section>
    ${pekan(H, hari, kini)}
  </div>`;
}
function tugasTampil(H, kini, bln, saring) {
  if (st.status === 'Selesai') return H.Tugas.filter(t => L.TUGAS_BERES.includes(t.status) && t.selesai_pada && tglWib(Date.parse(t.selesai_pada)).slice(0, 7) === bln && saring(t)).sort((a, b) => a.selesai_pada < b.selesai_pada ? 1 : -1).slice(0, 6);
  if (st.status === 'Semua') return H.Tugas.filter(t => t.tenggat && t.tenggat.slice(0, 7) === bln && t.status !== 'Tidak Berlaku' && saring(t)).sort((a, b) => a.tenggat < b.tenggat ? -1 : 1).slice(0, 6);
  // Tugas yang baru dicentang tetap terlihat sampai halaman ditinggalkan, supaya bisa dibatalkan.
  const baru = [...st.barusan].map(i => S.satu('Tugas', i)).filter(t => t && L.TUGAS_BERES.includes(t.status)), s = L.tugasPenting(H, kini, saring).slice(0, Math.max(1, 3 - baru.length));
  return [...baru.slice(-2), ...s];
}
export function barisTugas(t, H, kini, penuh) {
  const beres = L.TUGAS_BERES.includes(t.status), lt = L.terlambat(t, kini), asal = (H.pel.get(t.sumber_id) || H.plg.get(t.sumber_id) || {}).judul || (H.alat.get(t.sumber_id) || {}).nama;
  return html`<li class="tugas ${beres && 'beres'} ${t.status === 'Batal' && 'batal'}"><input type="checkbox" class="kotak" data-ganti="${penuh ? 'cekTugas' : 'dbCek'}" data-id="${t.id}" data-fk="cek-${t.id}" aria-label="Selesai: ${t.judul}" ${beres && mentah('checked')} ${t.status === 'Batal' && mentah('disabled')}><button type="button" class="baris" data-aksi="ubahTugas" data-id="${t.id}"><span class="baris-isi"><b>${t.judul}</b><small>${t.tenggat && html`<span class="${lt && 'telat'}">${lt && ikon('awas', 14)}${beres ? tgl(t.tenggat) : relatif(t.tenggat, kini)}</span>`}${asal && html`<span>${asal}</span>`}${!t.tenggat && !asal && html`<span>Tanpa tenggat</span>`}</small></span></button>${penuh && html`<div class="pilih mini"><select data-ganti="statusTugas" data-id="${t.id}" data-fk="st-${t.id}" aria-label="Status ${t.judul}">${['Belum', 'Dikerjakan', 'Dikirim', 'Selesai', 'Ditunda', 'Batal'].map(x => html`<option ${x === t.status && mentah('selected')}>${x}</option>`)}</select>${ikon('cbawah', 14)}</div>`}</li>`;
}
function pekan(H, hari, kini) {
  const isi = L.kalender(H, hari, tambahHari(hari, 6)), pilih = st.hari && st.hari >= hari && st.hari <= tambahHari(hari, 6) ? st.hari : hari, a = isi.filter(x => x.tanggal === pilih);
  return html`<section class="kartu k-pekan" aria-labelledby="jdl-pkn"><header><h2 id="jdl-pkn">7 hari ke depan</h2><a class="tbl kecil" href="#/tugas/kalender">Kalender</a></header>
    <div class="pekan" role="group" aria-label="Pilih hari">${[...Array(7)].map((_, i) => { const t = tambahHari(hari, i), n = isi.filter(x => x.tanggal === t).length; return html`<button type="button" data-aksi="dbHari" data-t="${t}" data-fk="h${i}" aria-pressed="${t === pilih}" aria-label="${tgl(t, 'penuh')}, ${n} agenda"><small>${HARI[hariDari(t)].slice(0, 3)}</small><b>${+t.slice(8)}</b><i class="${n && 'ada'}">${n || ''}</i></button>`; })}</div>
    ${a.length ? html`<ul class="daftar">${a.slice(0, 4).map(x => barisAgenda(x))}</ul>${a.length > 4 && html`<p class="redup">dan ${a.length - 4} lagi</p>`}` : html`<p class="redup pekan-kosong">Tidak ada agenda pada ${tgl(pilih, 'penuh')}.</p>`}</section>`;
}
const BUKA = { Sesi: 'bukaSesi', Tugas: 'ubahTugas', Peluang: 'bukaPeluang', Tools: 'bukaAlat', Pelatihan: 'bukaPelatihan' };
export const NAMA_JENIS = { sesi: 'Sesi', tugas: 'Tugas', peluang: 'Pendaftaran', akses: 'Akses', alat: 'Langganan' };
export const barisAgenda = (x, tumpuk) => html`<li><button type="button" class="baris" data-aksi="${BUKA[x.lembar]}" data-id="${x.id}"><span class="tanda j-${x.jenis}">${ikon(IKON_JENIS[x.jenis])}</span><span class="baris-isi"><b>${x.judul}</b><small>${x.jenis === 'sesi' ? `${jamWib(x.waktu)} sampai ${jamWib(L.selesaiSesi(x.data))} WIB` : x.jenis === 'akses' ? tgl(x.tanggal) : NAMA_JENIS[x.jenis] + (x.data.tenggat && x.data.tenggat.length > 10 ? ', ' + jamWib(x.waktu) : '')}${tumpuk && ', bertumpuk'}</small></span></button></li>`;

export function gambar(el) { gambarUlang(el, isi()); bentukKaca(el); }
export function pasang(el) {
  const o = new ResizeObserver(() => bentukKaca(el)); o.observe(el); const t = () => ulang(); document.addEventListener('tema', t); st.barusan.clear();
  return () => { o.disconnect(); document.removeEventListener('tema', t); };
}
/** Kartu kaca diberi lekukan di sudut kiri bawah sebagai dudukan lencana bulat. */
function bentukKaca(el) {
  const k = el.querySelector('.agenda-kaca'); if (!k) return;
  if (innerWidth < 900) { k.style.clipPath = ''; return; }
  // N = sisi lekukan, R = jari-jari cekung yang sepusat dengan lencana, r = sudut kartu, c = sudut cembung di kedua ujung lekukan.
  const w = k.offsetWidth, h = k.offsetHeight, r = 30, N = 112, R = 62, c = 24;
  k.style.clipPath = `path('M${r} 0H${w - r}A${r} ${r} 0 0 1 ${w} ${r}V${h - r}A${r} ${r} 0 0 1 ${w - r} ${h}H${N + c}A${c} ${c} 0 0 1 ${N} ${h - c}V${h - N + R}A${R} ${R} 0 0 0 ${N - R} ${h - N}H${c}A${c} ${c} 0 0 1 0 ${h - N - c}V${r}A${r} ${r} 0 0 1 ${r} 0Z')`;
}
