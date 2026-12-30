import { html, mentah, tgl, tglWib, tambahBulan, tambahHari, namaBulan, hariDari, akhirTenggat, selisihHari } from '../util.js';
import { ikon } from '../ikon.js';
import * as S from '../simpan.js';
import * as L from '../logika.js';
import { aksi, kosong } from '../ui.js';
import { IKON_JENIS } from '../lembar.js';
import { barisTugas, barisAgenda, NAMA_JENIS } from './hariini.js';
import { gambar as ulang } from '../app.js';

const st = { tab: null, bulan: null, pilih: null, mode: 'bulan', selesai: false };
aksi({ tTab: d => { st.tab = d.t; ulang(); }, kBulan: d => { st.bulan = tambahBulan(st.bulan || tglWib(Date.now()).slice(0, 7), +d.n); st.pilih = null; ulang(); }, kHari: d => { st.pilih = d.t; if (d.t.slice(0, 7) !== st.bulan) st.bulan = d.t.slice(0, 7); ulang(); }, kMode: d => { st.mode = d.t; ulang(); }, kKini: () => { st.bulan = st.pilih = null; ulang(); }, tBeres: (d, el) => { st.selesai = el.checked; ulang(); } });

export function isi(k) {
  const kini = Date.now(), hari = tglWib(kini), H = S.H(), T = H.Tugas.filter(t => t.status !== 'Tidak Berlaku'), buka = t => L.TUGAS_BUKA.includes(t.status), n = t => selisihHari(hari, t.tenggat);
  const G = { hari: t => t.tenggat && n(t) === 0, pekan: t => t.tenggat && n(t) >= 0 && n(t) <= 7, telat: t => t.tenggat && akhirTenggat(t.tenggat) < kini, tanpa: t => !t.tenggat };
  // Buka di kelompok pertama yang ada isinya, sampai pengguna memilih sendiri.
  const aktif = st.tab || ['hari', 'telat', 'pekan', 'tanpa'].find(a => T.some(t => G[a](t) && buka(t))) || 'hari';
  const tampil = T.filter(t => G[aktif](t) && (buka(t) || (st.selesai && !(aktif === 'telat')))).sort((a, b) => (a.tenggat || '9').localeCompare(b.tenggat || '9') || (a.urutan || 99) - (b.urutan || 99)), kal = k.arg[0] === 'kalender';
  const TAB = [['hari', 'Hari Ini'], ['pekan', '7 Hari'], ['telat', 'Terlambat'], ['tanpa', 'Tanpa Tenggat']];
  const tugas = html`<section class="kartu" aria-labelledby="jt"><header><h2 id="jt">Tugas</h2><button type="button" class="tbl kecil" data-aksi="tambahTugas">${ikon('tambah', 16)} Tambah tugas</button></header><div class="segmen" role="group" aria-label="Kelompok tugas">${TAB.map(([a, b]) => html`<button type="button" data-aksi="tTab" data-t="${a}" data-fk="tt-${a}" aria-pressed="${a === aktif}">${b} <i>${T.filter(t => G[a](t) && buka(t)).length}</i></button>`)}</div>
    ${aktif !== 'telat' && html`<label class="saklar-baris" style="margin-top:8px"><span>Tampilkan yang sudah selesai</span><input type="checkbox" role="switch" class="saklar" data-ganti="tBeres" data-fk="tb" ${st.selesai && mentah('checked')}></label>`}
    ${tampil.length ? html`<ul class="daftar">${tampil.slice(0, 80).map(t => barisTugas(t, H, kini, true))}</ul>${tampil.length > 80 && html`<p class="redup">Menampilkan 80 dari ${tampil.length} tugas.</p>`}` : kosong('', { hari: 'Tidak ada tenggat hari ini', pekan: 'Tujuh hari ke depan kosong', telat: 'Tidak ada yang terlambat', tanpa: 'Semua tugas punya tenggat' }[aktif], { hari: 'Cek tab 7 Hari untuk yang akan datang.', pekan: 'Tugas baru dari pelatihan akan muncul begitu tenggatnya diisi.', telat: 'Tugas yang lewat tenggat akan muncul di sini.', tanpa: 'Checklist pelatihan tanpa tanggal akan muncul di sini.' }[aktif])}</section>`;
  return html`<div class="kepala"><div><h1>Task Center</h1><p>${tgl(hari, 'penuh')}</p></div><nav class="segmen hanya-hp-fleks" aria-label="Bagian"><a href="#/tugas" ${!kal && mentah('aria-current="page"')}>Tugas</a><a href="#/tugas/kalender" ${kal && mentah('aria-current="page"')}>Kalender</a></nav></div><div class="kal-kolom ${kal ? 'lihat-kal' : 'lihat-tugas'}">${tugas}${kalender(H, hari, kini)}</div>`;
}
function kalender(H, hari) {
  const bln = st.bulan || hari.slice(0, 7), awal = bln + '-01', akhir = tambahHari(tambahBulan(bln, 1) + '-01', -1), geser = (hariDari(awal) + 6) % 7, dari = tambahHari(awal, -geser), sel = Math.ceil((geser + +akhir.slice(8)) / 7) * 7, isi = L.kalender(H, dari, tambahHari(dari, sel - 1)), pilih = st.pilih || (bln === hari.slice(0, 7) ? hari : awal), tumpuk = L.bentrokSesi(H.Sesi), per = {};
  isi.forEach(x => (per[x.tanggal] = per[x.tanggal] || []).push(x)); const a = per[pilih] || [], ada = a.some(x => x.jenis === 'sesi' && tumpuk.has(x.id)), dBulan = isi.filter(x => x.tanggal.slice(0, 7) === bln);
  return html`<section class="kartu bagian-kal" aria-label="Kalender"><div class="kal-atas"><div><button type="button" class="tbl-ikon" data-aksi="kBulan" data-n="-1" data-fk="kmin" aria-label="Bulan sebelumnya">${ikon('ckiri')}</button><h2 aria-live="polite">${namaBulan(bln)}</h2><button type="button" class="tbl-ikon" data-aksi="kBulan" data-n="1" data-fk="kplus" aria-label="Bulan berikutnya">${ikon('ckanan')}</button>${bln !== hari.slice(0, 7) && html`<button type="button" class="tbl kecil" data-aksi="kKini">Hari ini</button>`}</div><div class="segmen" role="group" aria-label="Tampilan kalender">${[['bulan', 'Bulan'], ['daftar', 'Daftar']].map(([x, y]) => html`<button type="button" data-aksi="kMode" data-t="${x}" data-fk="km-${x}" aria-pressed="${st.mode === x}">${y}</button>`)}</div></div>
    ${st.mode === 'bulan' ? html`<div class="kal">${['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map(x => html`<span>${x}</span>`)}${[...Array(sel)].map((_, i) => { const t = tambahHari(dari, i), x = per[t] || [], j = [...new Set(x.map(y => y.jenis))]; return html`<button type="button" data-aksi="kHari" data-t="${t}" data-fk="k${i}" aria-pressed="${t === pilih}" class="${t.slice(0, 7) !== bln && 'luar'} ${t === hari && 'kini'}" aria-label="${tgl(t, 'penuh')}, ${x.length} agenda"><b>${+t.slice(8)}</b><span class="isi-hari">${j.map(y => html`<span class="j-${y}">${ikon(IKON_JENIS[y], 15)}</span>`)}</span></button>`; })}</div>
      <p class="keterangan">${Object.entries(NAMA_JENIS).map(([x, y]) => html`<span class="j-${x}">${ikon(IKON_JENIS[x], 15)} ${y}</span>`)}</p>
      <h3 class="hari-kelompok">${tgl(pilih, 'penuh')}</h3>${ada && html`<p class="kotak-awas ringkas" role="status">${ikon('awas')}<span>Ada sesi yang jamnya bertumpuk. Jadwal tidak diubah otomatis.</span></p>`}${a.length ? html`<ul class="daftar">${a.map(x => barisAgenda(x, tumpuk.has(x.id)))}</ul>` : html`<p class="redup">Tidak ada agenda.</p>`}`
    : dBulan.length ? [...new Set(dBulan.map(x => x.tanggal))].map(t => html`<h3 class="hari-kelompok">${tgl(t, 'penuh')}</h3><ul class="daftar">${per[t].map(x => barisAgenda(x, tumpuk.has(x.id)))}</ul>`) : kosong('', 'Bulan ini kosong', 'Sesi, tenggat, pendaftaran, dan perpanjangan akan muncul di sini.')}</section>`;
}
