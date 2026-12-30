import { html, mentah, parse, tgl, tglWib } from '../util.js';
import { ikon } from '../ikon.js';
import * as S from '../simpan.js';
import { aksi, kosong, lencana } from '../ui.js';
import { gambar as ulang } from '../app.js';

const st = { q: '', j: '' }; aksi({ vCari: (d, el) => { st.q = el.value; ulang(); }, vJenis: d => { st.j = d.t; ulang(); } });
const IK = { Video: 'video', Foto: 'gambar', Tautan: 'tautan', Sertifikat: 'sertifikat', Dokumen: 'berkas', Karya: 'buku' };
export const subBrankas = a => html`<nav class="segmen" aria-label="Bagian Brankas"><a href="#/brankas" ${a === 'isi' && mentah('aria-current="page"')}>Karya dan sertifikat</a><a href="#/laporan" ${a === 'lap' && mentah('aria-current="page"')}>Laporan</a></nav>`;
export function isi() {
  const H = S.H(), q = st.q.trim().toLowerCase();
  const semua = [...H.Bukti.map(b => ({ id: b.id, aksi: 'bukaBukti', judul: b.judul, tanggal: b.tanggal, jenis: b.jenis || 'Karya', kel: b.jenis === 'Sertifikat' ? 'sertifikat' : 'karya', berkas: b.file_id, asal: parse(b.pelatihan_ids_json, []).map(i => (H.pel.get(i) || {}).judul).filter(Boolean)[0], draf: b.status !== 'Selesai' })),
    ...H.Pelatihan.filter(p => p.status_sertifikat === 'Diterima' || p.sertifikat_file_id || p.sertifikat_url).map(p => ({ id: p.id, aksi: 'bukaSertifikat', judul: 'Sertifikat ' + p.judul, tanggal: p.tanggal_terbit || tglWib(Date.parse(p.diubah)), jenis: 'Sertifikat', kel: 'sertifikat', berkas: p.sertifikat_file_id, asal: p.penyelenggara }))].sort((a, b) => a.tanggal < b.tanggal ? 1 : -1);
  const d = semua.filter(x => (!st.j || x.kel === st.j) && (!q || (x.judul + ' ' + (x.asal || '')).toLowerCase().includes(q))), arsip = S.semua('Bukti').filter(b => b.arsip);
  return html`<div class="kepala"><div><h1>Brankas</h1><p>Sertifikat dan karya sebagai bukti belajar. Berkasnya tersimpan privat di Google Drive Anda.</p></div><div class="deret">${subBrankas('isi')}<button type="button" class="tbl utama" data-aksi="tambahBukti">${ikon('tambah', 18)} Simpan karya</button></div></div>
    ${semua.length > 0 && html`<div class="alat-baris"><div class="kolom-cari">${ikon('cari')}<input type="search" id="vq" data-ketik="vCari" value="${st.q}" aria-label="Cari di Brankas" placeholder="Judul atau asal pelatihan"></div><div class="segmen" role="group" aria-label="Jenis">${[['', 'Semua'], ['karya', 'Karya'], ['sertifikat', 'Sertifikat']].map(([a, b]) => html`<button type="button" data-aksi="vJenis" data-t="${a}" data-fk="v-${a}" aria-pressed="${a === st.j}">${b}</button>`)}</div></div>`}
    ${d.length ? html`<ul class="brankas">${d.slice(0, 90).map(x => { const g = S.gambarMini(x.berkas); return html`<li class="${x.kel}"><button type="button" data-aksi="${x.aksi}" data-id="${x.id}"><span class="muka">${g ? html`<img src="${g}" alt="" width="280" height="210" loading="lazy">` : ikon(IK[x.jenis] || 'berkas', 40)}</span><span><b>${x.judul}</b><small>${tgl(x.tanggal)}${x.asal && ', ' + x.asal}</small></span>${x.draf && lencana('Draf', 'hangat')}</button></li>`; })}</ul>`
    : semua.length ? kosong('', 'Tidak ada yang cocok', 'Coba kata lain.') : kosong('jalan', 'Brankas masih kosong', 'Simpan karya pertama: modul ajar, video praktik, atau rubrik. Sertifikat pelatihan ikut tampil begitu dicatat.', html`<button type="button" class="tbl utama" data-aksi="tambahBukti">${ikon('tambah')} Simpan karya</button>`)}
    ${arsip.length > 0 && html`<details class="teks-asli" style="margin-top:26px"><summary>Arsip (${arsip.length})</summary><ul class="daftar">${arsip.map(b => html`<li class="baris"><span class="baris-isi"><b>${b.judul}</b></span><button type="button" class="tbl kecil" data-aksi="pulihkan" data-lembar="Bukti" data-id="${b.id}">Pulihkan</button><button type="button" class="tbl kecil bahaya" data-aksi="hapusPermanen" data-lembar="Bukti" data-id="${b.id}">Hapus</button></li>`)}</ul></details>`}`;
}
aksi({ bukaSertifikat: d => { location.hash = '#/belajar/' + d.id + '/sertifikat'; } });
