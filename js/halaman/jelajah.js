import { html, relatif, uang } from '../util.js';
import { ikon } from '../ikon.js';
import * as S from '../simpan.js';
import * as L from '../logika.js';
import { aksi, kosong, lencana, pilihan } from '../ui.js';
import { gambar as ulang } from '../app.js';

const TAB = [['inbox', 'Inbox', ['Baru', 'Direview', 'Ditunda']], ['tertarik', 'Tertarik', ['Tertarik']], ['terdaftar', 'Terdaftar', ['Terdaftar']], ['terlewat', 'Terlewat', ['Terlewat']], ['ditutup', 'Ditutup', ['Tidak Diikuti', 'Dibatalkan']], ['arsip', 'Arsip', null]];
const st = { tab: 'inbox', q: '', biaya: '', prio: '', kat: '', urut: 'tenggat', batas: 30 };
aksi({ jTab: d => { st.tab = d.t; st.batas = 30; ulang(); }, jCari: (d, el) => { st.q = el.value; ulang(); }, jBiaya: (d, el) => { st.biaya = el.value; ulang(); }, jPrio: (d, el) => { st.prio = el.value; ulang(); }, jKat: (d, el) => { st.kat = el.value; ulang(); }, jUrut: (d, el) => { st.urut = el.value; ulang(); }, jLagi: () => { st.batas += 30; ulang(); }, jReset: () => { Object.assign(st, { q: '', biaya: '', prio: '', kat: '' }); ulang(); } });

export function isi() {
  const kini = Date.now(), q = st.q.trim().toLowerCase(), semua = S.semua('Peluang'), saring = p => (!q || [p.judul, p.penyelenggara, p.teks_asli, p.url].some(x => x.toLowerCase().includes(q))) && (!st.biaya || (p.jenis_biaya || 'Belum Diketahui') === st.biaya) && (!st.prio || p.prioritas === st.prio) && (!st.kat || p.kategori_id === st.kat);
  const masuk = (t, p) => t[2] ? !p.arsip && t[2].includes(L.statusPeluang(p, kini)) : p.arsip, tab = TAB.find(t => t[0] === st.tab), cocok = semua.filter(saring);
  const urut = { tenggat: (a, b) => (a.tenggat || '9999') < (b.tenggat || '9999') ? -1 : 1, baru: (a, b) => a.dibuat < b.dibuat ? 1 : -1, prio: (a, b) => (a.prioritas || 'P9') < (b.prioritas || 'P9') ? -1 : 1 }[st.urut];
  const d = cocok.filter(p => masuk(tab, p)).sort(urut), disaring = q || st.biaya || st.prio || st.kat;
  return html`<div class="kepala"><div><h1>Jelajah</h1><p>Semua peluang belajar yang pernah Anda tangkap, dari baru masuk sampai terdaftar.</p></div></div>
    <div class="alat-baris"><div class="kolom-cari">${ikon('cari')}<input type="search" id="jq" data-ketik="jCari" value="${st.q}" aria-label="Cari peluang" placeholder="Judul, penyelenggara, atau isi teks"></div>${pilihan('jBiaya', [['', 'Semua biaya'], 'Gratis', 'Berbayar', 'Beasiswa/Subsidi', 'Belum Diketahui'], st.biaya, 'Saring biaya')}${pilihan('jPrio', [['', 'Semua prioritas'], 'P1', 'P2', 'P3', 'P4'], st.prio, 'Saring prioritas')}${pilihan('jKat', [['', 'Semua kategori'], ...S.kategori().map(k => [k.id, k.nama])], st.kat, 'Saring kategori')}${pilihan('jUrut', [['tenggat', 'Tenggat terdekat'], ['baru', 'Terbaru masuk'], ['prio', 'Prioritas']], st.urut, 'Urutkan')}</div>
    <div class="segmen bagian-atas" role="group" aria-label="Status peluang">${TAB.map(t => html`<button type="button" data-aksi="jTab" data-t="${t[0]}" data-fk="t-${t[0]}" aria-pressed="${t[0] === st.tab}">${t[1]} <i>${cocok.filter(p => masuk(t, p)).length}</i></button>`)}</div>
    ${d.length ? html`<ul class="susun">${d.slice(0, st.batas).map(p => kartu(p, kini))}</ul>${d.length > st.batas && html`<button type="button" class="tbl" data-aksi="jLagi">Tampilkan ${Math.min(30, d.length - st.batas)} lagi</button>`}`
    : disaring ? kosong('', 'Tidak ada yang cocok', 'Coba kata lain atau hapus filternya.', html`<button type="button" class="tbl" data-aksi="jReset">Hapus filter</button>`)
    : st.tab === 'inbox' ? kosong('danau', 'Inbox kosong', 'Tempel tautan dari Instagram atau grup, atau unggah posternya. Judul boleh menyusul.', html`<button type="button" class="tbl utama" data-aksi="tangkap">${ikon('tambah')} Tangkap peluang</button>`)
    : kosong('', { tertarik: 'Belum ada yang ditandai Tertarik', terdaftar: 'Belum ada yang terdaftar', terlewat: 'Tidak ada yang terlewat', ditutup: 'Belum ada yang ditutup', arsip: 'Arsip kosong' }[st.tab], st.tab === 'terlewat' ? 'Peluang masuk ke sini bila batas daftarnya lewat sebelum Anda mendaftar.' : 'Ubah status lewat detail peluang.')}`;
}
function kartu(p, kini) {
  const s = L.statusPeluang(p, kini), g = p.file_id && S.gambarMini(p.file_id), telat = p.tenggat && s !== 'Terdaftar', n = p.tenggat && relatif(p.tenggat, kini), dekat = /^(Hari|Besok|H-[1-3]$)/.test(n || '');
  return html`<li><article class="peluang">${g && html`<img class="gbr" src="${g}" alt="" width="400" height="225" loading="lazy">`}<div class="isi-kartu"><div class="deret">${p.prioritas && lencana(p.prioritas)}${p.jenis_biaya && p.jenis_biaya !== 'Belum Diketahui' && lencana(p.jenis_biaya === 'Berbayar' && p.biaya !== '' ? uang(p.biaya, p.mata_uang) : p.jenis_biaya)}${s !== 'Baru' && lencana(s)}</div>
    <h2><button type="button" data-aksi="bukaPeluang" data-id="${p.id}" class="${!p.judul && 'tanpa'}">${p.judul || 'Tanpa judul'}</button></h2>${(p.penyelenggara || p.url) && html`<p class="meta">${p.penyelenggara || p.url_kanonik}</p>`}
    <div class="bawah-kartu">${telat ? html`<span class="lencana ${s === 'Terlewat' ? 'bahaya' : dekat && 'hangat'}">${n}</span>` : html`<span class="meta">${p.tenggat ? '' : 'Tanpa batas daftar'}</span>`}${p.arsip ? html`<button type="button" class="tbl kecil" data-aksi="pulihkan" data-lembar="Peluang" data-id="${p.id}">Pulihkan</button>` : ['Terdaftar', 'Tidak Diikuti', 'Dibatalkan'].includes(s) ? '' : html`<button type="button" class="tbl kecil" data-aksi="daftar" data-id="${p.id}">${ikon('centang', 16)} Sudah daftar</button>`}</div></div></article></li>`;
}
