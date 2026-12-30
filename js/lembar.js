// Semua formulir, panel detail, dan aksi yang dipakai di lebih dari satu halaman.
import { html, mentah, urlSah, kanonik, tgl, tenggatTeks, relatif, tglWib, tambahHari, uang, parse, jamWib, ZONA, selisihHari } from './util.js';
import { ikon } from './ikon.js';
import * as S from './simpan.js';
import * as L from './logika.js';
import { aksi, buka, formulir, kabar, kecilkan, kosong, lencana, pilihan, tanya, pasang } from './ui.js';

export const pergi = h => { location.hash = h; };
const oKat = () => [['', 'Tanpa kategori'], ...S.kategori().map(k => [k.id, k.nama])];
const oZona = Object.entries(ZONA).map(([k, v]) => [k, v[0]]);
const oMu = ['IDR', 'USD', 'EUR', 'SGD', 'MYR'];
export const PRIORITAS = [['', 'Belum dipilih'], ['P1', 'P1, utama'], ['P2', 'P2'], ['P3', 'P3'], ['P4', 'P4, kapan-kapan']];
export const JENIS_BIAYA = [['', 'Belum dipilih'], 'Gratis', 'Berbayar', 'Beasiswa/Subsidi', 'Belum Diketahui'];
const kini = () => Date.now(), hariIni = () => tglWib(Date.now());
const luar = (u, t, k = 'tbl') => html`<a class="${k}" href="${u}" target="_blank" rel="noopener noreferrer">${t}</a>`;

export function arsipkan(n, id, nama) { S.arsipkan(n, id); kabar(`${nama} diarsipkan.`, { tombol: 'Urungkan', fn: () => S.pulihkan(n, id) }); }

// ---------------- Tangkap peluang
export function tangkap(awal = {}) {
  let paksaTerpisah = false;
  const f = formulir({
    judul: 'Tangkap peluang', kirim: 'Simpan', nilai: awal,
    medan: [
      { n: 'isi', l: 'Tempel tautan atau teks', t: 'area', baris: 4, p: 'https://… atau salinan info dari grup', fokus: true },
      { n: 'poster', l: 'Poster', t: 'berkas', ops: true, p: 'JPG, PNG, WebP, atau PDF. Maksimal 5 MB' },
      { n: 'judul', l: 'Judul', ops: true, p: 'Boleh kosong, isi nanti' },
      { n: 'tenggat', l: 'Batas daftar', t: 'tenggat', ops: true, k: 'Tanpa jam berarti pukul 23.59 WIB.' }
    ],
    async simpan(v, b, { form }) {
      const url = (/(https?:\/\/[^\s<>"']+)/i.exec(v.isi) || [])[1] || '', teks = v.isi.replace(url, '').trim();
      if (!v.isi && !v.judul && !b.poster) { f.galat('isi', 'Isi tautan, teks, judul, atau poster.'); return false; }
      const k = kanonik(url), lama = k && S.semua('Peluang').find(p => p.url_kanonik === k && !p.arsip);
      if (lama && !paksaTerpisah) {
        pasang(form.querySelector('.form-sisip'), html`<div class="kotak-awas" role="alert">${ikon('info')}<div><p>Tautan ini sudah tersimpan sebagai <b>${lama.judul || 'Tanpa judul'}</b>.</p><div class="deret"><button type="button" class="tbl kecil" data-dob="lama">Buka yang lama</button><button type="button" class="tbl kecil" data-dob="gabung">Gabung</button><button type="button" class="tbl kecil" data-dob="pisah">Simpan terpisah</button></div></div></div>`);
        form.querySelector('.form-sisip').onclick = async e => {
          const a = e.target.dataset.dob; if (!a) return;
          if (a === 'pisah') { paksaTerpisah = true; form.requestSubmit(); return; }
          if (a === 'gabung') {
            const isi = {}; if (!lama.judul && v.judul) isi.judul = v.judul; if (!lama.tenggat && v.tenggat) isi.tenggat = v.tenggat;
            if (teks && !lama.teks_asli.includes(teks)) isi.teks_asli = (lama.teks_asli ? lama.teks_asli + '\n\n' : '') + teks;
            S.ubah('Peluang', lama.id, isi); if (b.poster && !lama.file_id) S.lampirkan('Peluang', lama.id, await kecilkan(b.poster)); kabar('Digabung ke data yang lama.');
          }
          f.tutup(); detailPeluang(lama.id);
        };
        form.querySelector('[data-dob]').focus(); return false;
      }
      const id = S.tambah('Peluang', { judul: v.judul, url, url_kanonik: k, teks_asli: teks, tenggat: v.tenggat, status: 'Baru', mata_uang: 'IDR', ...(b.poster ? { _adaBerkas: true } : {}) });
      if (b.poster) S.lampirkan('Peluang', id, await kecilkan(b.poster));
      kabar('Tersimpan di Inbox.', { tombol: 'Lengkapi', fn: () => detailPeluang(id) });
    }
  });
  return f;
}

export function formPeluang(id) {
  const p = S.satu('Peluang', id);
  formulir({
    judul: 'Ubah peluang', nilai: p, medan: [
      { n: 'judul', l: 'Judul', fokus: true }, { n: 'penyelenggara', l: 'Penyelenggara' }, { n: 'url', l: 'Tautan', t: 'url', p: 'https://' },
      { n: 'tenggat', l: 'Batas daftar', t: 'tenggat', k: 'Tanpa jam berarti pukul 23.59 WIB.' },
      { n: 'kategori_id', l: 'Kategori', t: 'pilih', o: oKat(), lebar: 'separuh' }, { n: 'prioritas', l: 'Prioritas', t: 'pilih', o: PRIORITAS, lebar: 'separuh' },
      { n: 'mode', l: 'Cara ikut', t: 'pilih', o: [['', 'Belum dipilih'], 'Daring', 'Luring', 'Campuran'], lebar: 'separuh' }, { n: 'jenis_biaya', l: 'Jenis biaya', t: 'pilih', o: JENIS_BIAYA, lebar: 'separuh' },
      { n: 'biaya', l: 'Biaya', t: 'angka', k: 'Kosongkan bila belum diketahui.', lebar: 'separuh' }, { n: 'mata_uang', l: 'Mata uang', t: 'pilih', o: oMu, lebar: 'separuh' },
      { n: 'poster', l: 'Poster', t: 'berkas', p: p.file_id ? 'Poster sudah ada. Pilih untuk mengganti.' : '' }, { n: 'teks_asli', l: 'Teks asli', t: 'area', baris: 5 }, { n: 'alasan', l: 'Alasan tertarik atau tidak', t: 'area' }
    ],
    async simpan(v, b) { S.ubah('Peluang', id, { ...v, url_kanonik: kanonik(v.url) }); if (b.poster) S.lampirkan('Peluang', id, await kecilkan(b.poster)); kabar('Perubahan tersimpan.'); }
  });
}

export function detailPeluang(id) {
  const d = buka({
    kelas: 'sisi', hidup: true, judul: () => (S.satu('Peluang', id) || {}).judul || 'Tanpa judul', isi: () => {
      const p = S.satu('Peluang', id); if (!p) return null;
      const st = L.statusPeluang(p, kini()), g = S.gambarMini(p.file_id), pel = S.semua('Pelatihan').find(x => x.peluang_id === id), tutup = ['Tidak Diikuti', 'Dibatalkan'].includes(p.status);
      return html`
        ${p.file_id && (g ? html`<button type="button" class="poster" data-aksi="lihatBerkas" data-id="${p.file_id}" aria-label="Buka poster"><img src="${g}" alt="Poster ${p.judul || 'peluang'}" width="640" height="360"></button>` : html`<button type="button" class="tbl" data-aksi="lihatBerkas" data-id="${p.file_id}">${ikon('berkas')} Buka poster</button>`)}
        <div class="deret">${lencana(st)}${p.prioritas && lencana(p.prioritas)}${p.jenis_biaya && lencana(p.jenis_biaya)}${p.mode && lencana(p.mode)}</div>
        <dl class="rinci">
          <dt>Penyelenggara</dt><dd>${p.penyelenggara || 'Belum diisi'}</dd>
          <dt>Batas daftar</dt><dd>${p.tenggat ? html`${tenggatTeks(p.tenggat)} (${relatif(p.tenggat, kini())})` : 'Belum diisi'}</dd>
          <dt>Biaya</dt><dd>${p.jenis_biaya === 'Gratis' ? 'Gratis' : uang(p.biaya, p.mata_uang)}</dd>
          <dt>Kategori</dt><dd>${S.namaKategori(p.kategori_id) || 'Tanpa kategori'}</dd>
          ${p.alasan && html`<dt>Alasan</dt><dd>${p.alasan}</dd>`}
          <dt>Terakhir dicek</dt><dd>${p.terakhir_dicek ? tgl(p.terakhir_dicek) : 'Belum pernah'}</dd>
        </dl>
        ${p.teks_asli && html`<details class="teks-asli"><summary>Teks asli</summary><p>${p.teks_asli}</p></details>`}
        ${!pel && !p.arsip && html`<div class="medan"><label for="stp">Status</label><div class="pilih"><select id="stp" data-ganti="statusPeluang" data-id="${id}">${['Baru', 'Direview', 'Tertarik', 'Ditunda', 'Tidak Diikuti', 'Dibatalkan'].map(x => html`<option ${x === p.status && mentah('selected')}>${x}</option>`)}</select>${ikon('cbawah', 16)}</div></div>`}
        <div class="dlg-aksi rata">
          ${p.arsip ? html`<button type="button" class="tbl utama" data-aksi="pulihkan" data-lembar="Peluang" data-id="${id}">${ikon('pulih')} Pulihkan</button><button type="button" class="tbl bahaya" data-aksi="hapusPermanen" data-lembar="Peluang" data-id="${id}">Hapus permanen</button>`
          : pel ? html`<a class="tbl utama" href="#/belajar/${pel.id}" data-tutup>${ikon('belajar')} Buka pelatihan</a>` : !tutup && html`<button type="button" class="tbl utama" data-aksi="daftar" data-id="${id}">${ikon('centang')} Sudah daftar</button>`}
          ${p.url && html`<a class="tbl" href="${p.url}" target="_blank" rel="noopener noreferrer" data-aksi="bukaPeluangUrl" data-id="${id}">${ikon('luar')} Buka tautan</a>`}
          ${!p.arsip && html`<button type="button" class="tbl" data-aksi="ubahPeluang" data-id="${id}">${ikon('ubah')} Ubah</button><button type="button" class="tbl" data-aksi="arsipPeluang" data-id="${id}">${ikon('arsip')} Arsipkan</button>`}
        </div>`;
    }
  });
  return d;
}

// ---------------- Pelatihan
export function formPelatihan(id) {
  const p = id ? S.satu('Pelatihan', id) : { status: 'Terdaftar', status_sertifikat: 'Belum Ada', tautan_json: '[]' };
  formulir({
    judul: id ? 'Ubah pelatihan' : 'Tambah pelatihan', nilai: p, medan: [
      { n: 'judul', l: 'Judul pelatihan', w: true, fokus: true }, { n: 'penyelenggara', l: 'Penyelenggara', lebar: 'separuh' }, { n: 'batch', l: 'Batch', lebar: 'separuh', p: 'Batch 4' },
      { n: 'status', l: 'Status', t: 'pilih', o: ['Rencana', 'Terdaftar', 'Dikonfirmasi', 'Aktif', 'Jeda', 'Selesai', 'Mundur', 'Batal'], lebar: 'separuh' }, { n: 'kategori_id', l: 'Kategori', t: 'pilih', o: oKat(), lebar: 'separuh' },
      { n: 'tipe', l: 'Tipe', p: 'Webinar, bimtek, kursus', lebar: 'separuh' }, { n: 'email_terdaftar', l: 'Email yang dipakai daftar', t: 'email', lebar: 'separuh' },
      { n: 'akses_mulai', l: 'Akses mulai', t: 'tgl', lebar: 'separuh' }, { n: 'akses_akhir', l: 'Akses berakhir', t: 'tgl', lebar: 'separuh' },
      { n: 'tautan_json', l: 'Tautan penting', t: 'tautan' }, { html: ingatRahasia }, { n: 'catatan', l: 'Catatan', t: 'area' },
      ...(id ? [] : [{ n: '_cek', l: 'Buat checklist awal', t: 'cek', k: S.checklistAwal().isi.length + ' langkah dari template di Pengaturan.' }])
    ],
    simpan(v) {
      const cek = v._cek; delete v._cek;
      if (v.akses_mulai && v.akses_akhir && v.akses_akhir < v.akses_mulai) { kabar('Tanggal akses berakhir lebih awal daripada tanggal mulai.', { jenis: 'galat' }); return false; }
      if (id) { if (v.status === 'Selesai' && p.status !== 'Selesai') { const s = v.status; delete v.status; S.ubah('Pelatihan', id, v); statusPelatihan(id, s); } else S.ubah('Pelatihan', id, v); kabar('Perubahan tersimpan.'); return; }
      const baru = S.tambah('Pelatihan', { ...v, status_sertifikat: 'Belum Ada' });
      if (cek) S.checklistAwal().isi.forEach((c, i) => S.tambah('Tugas', { sumber_jenis: 'pelatihan', sumber_id: baru, jenis: 'checklist', judul: c[0], wajib: !!c[1], status: 'Belum', urutan: i + 1 }));
      kabar('Pelatihan ditambahkan.'); pergi('#/belajar/' + baru);
    }
  });
}
export const ingatRahasia = html`<p class="kotak-awas ringkas">${ikon('kunci')}<span>Jangan simpan password, OTP, atau kode akses di sini.</span></p>`;

export async function statusPelatihan(id, st) {
  if (st === 'Selesai') {
    const sisa = S.H().Tugas.filter(t => t.sumber_id === id && t.wajib && L.TUGAS_BUKA.includes(t.status));
    if (sisa.length && !await tanya({ judul: 'Masih ada yang wajib', teks: `${sisa.length} langkah wajib belum selesai, termasuk "${sisa[0].judul}". Pelatihan tetap bisa ditandai selesai.`, ya: 'Tandai selesai', tidak: 'Kembali' })) return false;
  }
  S.ubah('Pelatihan', id, { status: st }); return true;
}

export function formSesi(pelatihanId, id) {
  const s = id ? S.satu('Sesi', id) : { pelatihan_id: pelatihanId, wajib: true, zona_waktu: 'Asia/Jakarta', kehadiran: 'Belum' };
  formulir({
    judul: id ? 'Ubah sesi' : 'Tambah sesi', nilai: { ...s, tanggal: (s.mulai || '').slice(0, 10), jam: (s.mulai || '').slice(11), jam2: (s.selesai || '').slice(11), zona_waktu: s.zona_waktu || 'Asia/Jakarta', kehadiran: s.kehadiran || 'Belum' }, medan: [
      { n: 'judul', l: 'Judul sesi', w: true, fokus: true }, { n: 'tanggal', l: 'Tanggal', t: 'tgl', w: true }, { n: 'jam', l: 'Mulai', t: 'jam', w: true, lebar: 'sepertiga' }, { n: 'jam2', l: 'Selesai', t: 'jam', lebar: 'sepertiga' }, { n: 'zona_waktu', l: 'Zona', t: 'pilih', o: oZona, lebar: 'sepertiga' },
      { n: 'tautan', l: 'Tautan kelas', t: 'url', p: 'https://' }, { n: 'lokasi', l: 'Tempat', p: 'Zoom, aula, atau alamat' }, { html: ingatRahasia }, { n: 'wajib', l: 'Sesi wajib', t: 'cek' },
      ...(id ? [{ n: 'kehadiran', l: 'Kehadiran', t: 'pilih', o: ['Belum', 'Hadir', 'Tidak Hadir', 'Izin'], lebar: 'separuh' }, { n: 'menit_aktual', l: 'Menit belajar', t: 'angka', k: 'Kosongkan untuk memakai durasi jadwal.', lebar: 'separuh' }] : [])
    ],
    bawah: id && html`<button type="button" class="tbl" data-aksi="arsipData" data-lembar="Sesi" data-id="${id}" data-nama="Sesi" data-tutup>${ikon('arsip')} Arsipkan</button>`,
    simpan(v) {
      const { tanggal, jam, jam2, ...isi } = v; isi.mulai = tanggal + 'T' + jam; isi.selesai = jam2 ? (jam2 < jam ? tambahHari(tanggal, 1) : tanggal) + 'T' + jam2 : '';
      if (id) S.ubah('Sesi', id, isi); else S.tambah('Sesi', { ...isi, pelatihan_id: pelatihanId, kehadiran: 'Belum' });
      const calon = { ...isi, id: id || 'baru' }, tumpuk = S.H().Sesi.filter(x => x.id !== id && L.bentrokSesi([x, calon]).size && !(x.judul === isi.judul && x.mulai === isi.mulai));
      kabar(tumpuk.length ? `Tersimpan. Jamnya bertumpuk dengan "${tumpuk[0].judul}".` : 'Sesi tersimpan.', tumpuk.length ? { jenis: 'awas', lama: 6000 } : {});
    }
  });
}

export function formTugas(o = {}, id) {
  const t = id ? S.satu('Tugas', id) : { jenis: 'tugas', status: 'Belum', wajib: true, ...o };
  const sumber = [['', 'Tidak terkait'], ...S.H().Pelatihan.filter(p => !L.PELATIHAN_TUTUP.includes(p.status) || p.id === t.sumber_id).map(p => ['pelatihan|' + p.id, p.judul])];
  if (t.sumber_id && t.sumber_jenis !== 'pelatihan') { const x = S.satu(t.sumber_jenis === 'tool' ? 'Tools' : 'Peluang', t.sumber_id); if (x) sumber.push([t.sumber_jenis + '|' + t.sumber_id, x.judul || x.nama]); }
  formulir({
    judul: id ? 'Ubah tugas' : 'Tambah tugas', nilai: { ...t, sumber: t.sumber_id ? (t.sumber_jenis || 'pelatihan') + '|' + t.sumber_id : '' }, medan: [
      { n: 'judul', l: 'Tugas', w: true, fokus: true }, { n: 'tenggat', l: 'Tenggat', t: 'tenggat', k: 'Tanpa jam berarti pukul 23.59 WIB.' }, { n: 'sumber', l: 'Terkait dengan', t: 'pilih', o: sumber },
      { n: 'status', l: 'Status', t: 'pilih', o: ['Belum', 'Dikerjakan', 'Dikirim', 'Selesai', 'Ditunda', 'Batal', ...(t.jenis === 'checklist' ? ['Tidak Berlaku'] : [])] }, { n: 'wajib', l: 'Wajib', t: 'cek', k: 'Ikut dihitung dalam progres pelatihan.' },
      { n: 'tautan_kirim', l: 'Tautan pengumpulan', t: 'url', p: 'https://' }, { n: 'catatan', l: 'Catatan', t: 'area' }
    ],
    bawah: id && html`<button type="button" class="tbl" data-aksi="arsipData" data-lembar="Tugas" data-id="${id}" data-nama="Tugas" data-tutup>${ikon('arsip')} Arsipkan</button>`,
    simpan(v) {
      const { sumber: sb, status, ...isi } = v, [j, i] = sb ? sb.split('|') : ['', '']; isi.sumber_jenis = j; isi.sumber_id = i;
      if (id) { if (isi.tenggat !== t.tenggat) isi.tunda_sampai = ''; S.ubah('Tugas', id, isi); S.ubahTugas(id, status); }
      else { const b = S.tambah('Tugas', { ...isi, jenis: t.jenis, status: 'Belum', urutan: t.urutan || '' }); if (status !== 'Belum') S.ubahTugas(b, status); }
      kabar('Tugas tersimpan.');
    }
  });
}

export function formBiaya(sumber_jenis, sumber_id, id) {
  const b = id ? S.satu('Biaya', id) : { jenis: 'bayar', mata_uang: 'IDR', tanggal: hariIni() };
  formulir({
    judul: id ? 'Ubah biaya' : 'Catat biaya', nilai: b, medan: [
      { n: 'jenis', l: 'Jenis', t: 'pilih', o: [['bayar', 'Pembayaran'], ['tagihan', 'Tagihan (belum dibayar)'], ['refund', 'Pengembalian dana']] }, { n: 'komponen', l: 'Untuk', p: 'Pendaftaran, sertifikat, modul', k: 'Pakai nama yang sama pada tagihan dan pembayarannya.' },
      { n: 'nominal', l: 'Nominal', t: 'angka', w: true, lebar: 'separuh', fokus: true }, { n: 'mata_uang', l: 'Mata uang', t: 'pilih', o: oMu, lebar: 'separuh' }, { n: 'tanggal', l: 'Tanggal', t: 'tgl', w: true }, { n: 'bukti', l: 'Bukti pembayaran', t: 'berkas', p: b.bukti_file_id ? 'Bukti sudah ada. Pilih untuk mengganti.' : '' }
    ],
    bawah: id && html`<button type="button" class="tbl" data-aksi="arsipData" data-lembar="Biaya" data-id="${id}" data-nama="Biaya" data-tutup>${ikon('arsip')} Arsipkan</button>`,
    async simpan(v, bk) { const i = id || S.tambah('Biaya', { ...v, sumber_jenis, sumber_id }); if (id) S.ubah('Biaya', id, v); if (bk.bukti) S.lampirkan('Biaya', i, await kecilkan(bk.bukti)); kabar('Biaya tersimpan.'); }
  });
}

export function formAlat(id) {
  const t = id ? S.satu('Tools', id) : { status: 'Aktif', mata_uang: 'IDR', siklus: 'Bulanan' };
  formulir({
    judul: id ? 'Ubah alat' : 'Tambah alat atau langganan', nilai: t, medan: [
      { n: 'nama', l: 'Nama alat', w: true, fokus: true }, { n: 'fungsi', l: 'Dipakai untuk' }, { n: 'url', l: 'Tautan', t: 'url', p: 'https://' },
      { n: 'status', l: 'Status', t: 'pilih', o: ['Trial', 'Aktif', 'Berhenti'], lebar: 'separuh' }, { n: 'paket', l: 'Paket', p: 'Gratis, Pro', lebar: 'separuh' },
      { n: 'biaya', l: 'Biaya per siklus', t: 'angka', k: 'Kosongkan bila belum diketahui.', lebar: 'separuh' }, { n: 'mata_uang', l: 'Mata uang', t: 'pilih', o: oMu, lebar: 'separuh' },
      { n: 'siklus', l: 'Siklus', t: 'pilih', o: [['', 'Belum dipilih'], 'Bulanan', 'Tahunan', 'Sekali', 'Gratis'], lebar: 'separuh' }, { n: 'keputusan', l: 'Keputusan', t: 'pilih', o: [['', 'Belum diputuskan'], 'Lanjut', 'Pertimbangkan', 'Berhenti'], lebar: 'separuh' },
      { n: 'mulai', l: 'Mulai', t: 'tgl', lebar: 'separuh' }, { n: 'perpanjangan', l: 'Perpanjangan atau trial berakhir', t: 'tgl', lebar: 'separuh' }, { n: 'auto_renewal', l: 'Perpanjang otomatis', t: 'cek' },
      { n: 'label_akun', l: 'Label akun', p: 'Akun pribadi', lebar: 'separuh' }, { n: 'email_akun', l: 'Email akun', t: 'email', lebar: 'separuh' }, { html: ingatRahasia }
    ],
    bawah: id && html`<button type="button" class="tbl" data-aksi="arsipData" data-lembar="Tools" data-id="${id}" data-nama="Alat" data-tutup>${ikon('arsip')} Arsipkan</button>`,
    simpan(v) { if (id) { if (v.perpanjangan !== t.perpanjangan) { v.tunda_sampai = ''; v.terakhir_dicek = ''; } S.ubah('Tools', id, v); } else S.tambah('Tools', v); kabar('Alat tersimpan.'); }
  });
}
export function detailAlat(id) {
  buka({
    kelas: 'sisi', hidup: true, judul: () => (S.satu('Tools', id) || {}).nama || '', isi: () => {
      const t = S.satu('Tools', id); if (!t || t.arsip) return null; const b = S.H().Biaya.filter(x => x.sumber_jenis === 'tool' && x.sumber_id === id).sort((a, c) => a.tanggal < c.tanggal ? 1 : -1);
      return html`<div class="deret">${lencana(t.status)}${t.paket && lencana(t.paket)}${t.keputusan && lencana('Keputusan: ' + t.keputusan)}</div><dl class="rinci"><dt>Dipakai untuk</dt><dd>${t.fungsi || 'Belum diisi'}</dd><dt>Biaya</dt><dd>${uang(t.biaya, t.mata_uang)}${t.siklus && ', ' + t.siklus.toLowerCase()}</dd><dt>${t.status === 'Trial' ? 'Trial berakhir' : 'Perpanjangan'}</dt><dd>${t.perpanjangan ? html`${tgl(t.perpanjangan)} (${relatif(t.perpanjangan, kini())})${t.auto_renewal && ', otomatis'}` : 'Belum diisi'}</dd><dt>Akun</dt><dd>${[t.label_akun, t.email_akun].filter(Boolean).join(', ') || 'Belum diisi'}</dd></dl>
        <div class="dlg-aksi rata">${t.url && luar(t.url, html`${ikon('luar')} Buka situs`, 'tbl utama')}<button type="button" class="tbl" data-aksi="sudahCek" data-lembar="Tools" data-id="${id}">${ikon('centang')} Sudah dicek</button><button type="button" class="tbl" data-aksi="ubahAlat" data-id="${id}">${ikon('ubah')} Ubah</button></div>
        <section class="sub"><header><h3>Biaya</h3><button type="button" class="tbl kecil" data-aksi="tambahBiaya" data-jenis="tool" data-id="${id}">${ikon('tambah', 16)} Catat</button></header><p class="redup">Tagihan alat dicatat sekali di sini, walau dipakai banyak pelatihan.</p>${daftarBiaya(b)}</section>`;
    }
  });
}
export const daftarBiaya = b => b.length ? html`<ul class="daftar">${b.map(x => html`<li><button type="button" class="baris" data-aksi="ubahBiaya" data-id="${x.id}"><span class="baris-isi"><b>${x.komponen || { bayar: 'Pembayaran', tagihan: 'Tagihan', refund: 'Pengembalian dana' }[x.jenis]}</b><small>${{ bayar: 'Dibayar', tagihan: 'Tagihan', refund: 'Refund' }[x.jenis]}, ${tgl(x.tanggal)}</small></span><span class="angka">${x.jenis === 'refund' && '−'}${uang(x.nominal, x.mata_uang)}</span></button></li>`)}</ul>` : html`<p class="redup">Belum ada catatan biaya.</p>`;

export function formBukti(o = {}, id) {
  const b = id ? S.satu('Bukti', id) : { jenis: 'Karya', status: 'Selesai', tanggal: hariIni(), ...o }, ids = parse(b.pelatihan_ids_json, []);
  formulir({
    judul: id ? 'Ubah karya' : 'Simpan karya', nilai: { ...b, pel: ids[0] || '' }, medan: [
      { n: 'judul', l: 'Judul karya', w: true, fokus: true }, { n: 'jenis', l: 'Jenis', t: 'pilih', o: ['Karya', 'Dokumen', 'Video', 'Foto', 'Tautan', 'Sertifikat'], lebar: 'separuh' }, { n: 'status', l: 'Status', t: 'pilih', o: ['Selesai', 'Draf'], lebar: 'separuh' },
      { n: 'tanggal', l: 'Tanggal', t: 'tgl', w: true }, { n: 'url', l: 'Tautan', t: 'url', p: 'https://' }, { n: 'berkas', l: 'Berkas', t: 'berkas', p: b.file_id ? 'Berkas sudah ada. Pilih untuk mengganti.' : 'JPG, PNG, WebP, atau PDF. Maksimal 5 MB' },
      { n: 'pel', l: 'Hasil dari pelatihan', t: 'pilih', o: [['', 'Tidak terkait'], ...S.H().Pelatihan.map(p => [p.id, p.judul])] }, { n: 'deskripsi', l: 'Deskripsi', t: 'area' }, { n: 'dampak', l: 'Dampak di kelas', t: 'area', p: 'Apa yang berubah setelah karya ini dipakai?' }
    ],
    bawah: id && html`<button type="button" class="tbl" data-aksi="arsipData" data-lembar="Bukti" data-id="${id}" data-nama="Karya" data-tutup>${ikon('arsip')} Arsipkan</button>`,
    async simpan(v, bk) { const { pel, ...isi } = v; isi.pelatihan_ids_json = JSON.stringify(pel ? [pel, ...ids.filter(x => x !== pel && x !== ids[0])] : ids.slice(1)); const i = id || S.tambah('Bukti', isi); if (id) S.ubah('Bukti', id, isi); if (bk.berkas) S.lampirkan('Bukti', i, await kecilkan(bk.berkas)); kabar('Karya tersimpan.'); }
  });
}
export function formSertifikat(id) {
  const p = S.satu('Pelatihan', id);
  formulir({
    judul: 'Sertifikat', nilai: p, medan: [
      { n: 'status_sertifikat', l: 'Status', t: 'pilih', o: ['Belum Ada', 'Menunggu', 'Diterima', 'Tidak Ada'] }, { n: 'nomor_sertifikat', l: 'Nomor sertifikat' }, { n: 'jp', l: 'Jam pelajaran (JP)', t: 'angka', k: 'Kosongkan bila tidak tercantum.', lebar: 'separuh' }, { n: 'tanggal_terbit', l: 'Tanggal terbit', t: 'tgl', lebar: 'separuh' },
      { n: 'berkas', l: 'Berkas sertifikat', t: 'berkas', p: p.sertifikat_file_id ? 'Berkas sudah ada. Pilih untuk mengganti.' : 'JPG, PNG, WebP, atau PDF. Maksimal 5 MB' }, { n: 'sertifikat_url', l: 'Atau tautan sertifikat', t: 'url', p: 'https://' }
    ],
    async simpan(v, b) { S.ubah('Pelatihan', id, v); if (b.berkas) S.lampirkan('Pelatihan', id, await kecilkan(b.berkas)); kabar('Sertifikat tersimpan.'); }
  });
}

// ---------------- Tunda
export function tunda(lembar, id) {
  const h = hariIni(), x = S.satu(lembar, id), d = buka({
    judul: 'Ingatkan lagi', isi: html`<p class="redup">${x.tenggat && lembar === 'Tugas' ? 'Tenggat ' + tenggatTeks(x.tenggat) + ' tidak berubah. Hanya pengingatnya yang ditunda.' : 'Pengingat ini disembunyikan sampai tanggal yang dipilih.'}</p><div class="tumpuk">${[['Besok', 1], ['3 hari lagi', 3], ['Minggu depan', 7]].map(([l, n]) => html`<button type="button" class="tbl" data-sampai="${tambahHari(h, n)}">${l}<small>${tgl(tambahHari(h, n), 'pendek')}</small></button>`)}</div><div class="medan"><label for="tgltunda">Tanggal lain</label><div class="dua"><input type="date" id="tgltunda" min="${tambahHari(h, 1)}"><button type="button" class="tbl utama" data-pakai>Tunda</button></div></div>`
  });
  const jadi = s => { if (!s || s <= h) { kabar('Pilih tanggal setelah hari ini.', { jenis: 'galat' }); return; } S.ubah(lembar, id, { tunda_sampai: s, ...(lembar === 'Tugas' || lembar === 'Peluang' ? { status: 'Ditunda' } : {}) }); d.tutup(); kabar('Diingatkan lagi ' + tgl(s) + '.'); };
  d.el.addEventListener('click', e => { const b = e.target.closest('[data-sampai]'); if (b) jadi(b.dataset.sampai); else if (e.target.closest('[data-pakai]')) jadi(d.el.querySelector('#tgltunda').value); });
}

// ---------------- Pengingat: bentuk teks dan tombol dipakai Beranda, Dashboard, dan notifikasi
export const IKON_JENIS = { tugas: 'ceklis', sesi: 'video', peluang: 'jelajah', alat: 'alat', akses: 'jam' };
export function ketPengingat(r) {
  const x = r.data;
  if (r.jenis === 'sesi') return `${jamWib(r.waktu)} WIB${x.lokasi ? ', ' + x.lokasi : ''}`;
  if (r.jenis === 'tugas') return r.status === 'selesai' ? 'Selesai hari ini' : relatif(x.tenggat, kini());
  if (r.jenis === 'peluang') return r.status === 'selesai' ? 'Sudah daftar' : 'Daftar sebelum: ' + relatif(x.tenggat, kini()).replace('Hari ini', 'hari ini').replace('Besok', 'besok');
  const n = r.sisa === 0 ? 'hari ini' : r.sisa === 1 ? 'besok' : r.sisa + ' hari lagi';
  return r.jenis === 'akses' ? 'Akses kelas berakhir ' + n : (x.status === 'Trial' ? 'Trial berakhir ' : 'Perpanjangan ') + n;
}
export const tautanSesi = s => s.tautan || (parse((S.satu('Pelatihan', s.pelatihan_id) || {}).tautan_json, []).find(t => /zoom|meet|teams|kelas|lms/i.test(t.label + t.url)) || {}).url || '';
export function tombolPengingat(r, k = '') {
  const c = 'tbl ' + k, id = r.id;
  if (r.status === 'selesai' && r.jenis === 'peluang') { const p = S.semua('Pelatihan').find(x => x.peluang_id === id); return p && html`<a class="${c}" href="#/belajar/${p.id}">${ikon('belajar', 18)} Buka pelatihan</a>`; }
  if (r.status === 'selesai') return html`<button type="button" class="${c}" data-aksi="urungkan" data-lembar="${r.lembar}" data-id="${id}">${ikon('pulih', 18)} Urungkan</button>`;
  const tundaT = html`<button type="button" class="${c}" data-aksi="tunda" data-lembar="${r.lembar}" data-id="${id}">${ikon('tunda', 18)} Tunda</button>`, beres = html`<button type="button" class="${c} beres" data-aksi="selesai" data-lembar="${r.lembar}" data-id="${id}">${ikon('centang', 18)} Selesai</button>`;
  if (r.jenis === 'sesi') { const u = tautanSesi(r.data); return html`${u ? luar(u, html`${ikon('masuk', 18)} Masuk kelas`, c + ' utama') : html`<a class="${c} utama" href="#/belajar/${r.data.pelatihan_id}/jadwal">${ikon('kalender', 18)} Lihat jadwal</a>`}${tundaT}${beres}`; }
  if (r.jenis === 'tugas') return html`<button type="button" class="${c} utama" data-aksi="kerjakan" data-id="${id}">${ikon('ubah', 18)} Kerjakan</button>${tundaT}${beres}`;
  if (r.jenis === 'peluang') return html`<button type="button" class="${c} utama" data-aksi="bukaPeluang" data-id="${id}">${ikon('jelajah', 18)} Lihat dan daftar</button>${tundaT}`;
  if (r.jenis === 'alat') return html`<button type="button" class="${c} utama" data-aksi="bukaAlat" data-id="${id}">${ikon('alat', 18)} Cek langganan</button>${tundaT}${beres}`;
  return html`<a class="${c} utama" href="#/belajar/${id}/akses">${ikon('belajar', 18)} Buka pelatihan</a>${tundaT}${beres}`;
}
function sudahCek(lembar, id) {
  const x = S.satu(lembar, id), t = lembar === 'Tools' ? x.perpanjangan : x.akses_akhir, n = t ? selisihHari(hariIni(), t) : 0;
  S.ubah(lembar, id, { terakhir_dicek: hariIni(), tunda_sampai: t ? (n > 1 ? tambahHari(t, -1) : tambahHari(t, 1)) : '' });
}

export function notifikasi() {
  buka({
    judul: 'Pengingat', kelas: 'sisi', hidup: true, isi: () => {
      const s = L.pengingat(S.H(), kini()).semua.filter(r => r.status !== 'selesai');
      return s.length ? html`<ul class="daftar pengingat">${s.map(r => html`<li class="${r.status}"><div class="baris"><span class="tanda">${ikon(r.status === 'terlambat' ? 'awas' : IKON_JENIS[r.jenis])}</span><span class="baris-isi"><b>${r.judul}</b><small>${ketPengingat(r)}</small></span></div><div class="deret">${tombolPengingat(r, 'kecil')}</div></li>`)}</ul>` : kosong('danau', 'Tidak ada yang mendesak', 'Tugas terlambat, sesi hari ini, dan tenggat sampai tiga hari ke depan akan muncul di sini.');
    }
  });
}

export function cari() {
  const d = buka({ judul: 'Cari', kelas: 'cari', isi: html`<div class="kolom-cari">${ikon('cari')}<input type="text" enterkeyhint="search" id="kata" aria-label="Kata kunci" placeholder="Peluang, pelatihan, tugas, atau karya" autofocus autocomplete="off"></div><div id="hasil" aria-live="polite"><p class="redup">Ketik minimal dua huruf.</p></div>` });
  const inp = d.el.querySelector('#kata'), out = d.el.querySelector('#hasil');
  inp.oninput = () => {
    const q = inp.value.trim().toLowerCase(); if (q.length < 2) { pasang(out, html`<p class="redup">Ketik minimal dua huruf.</p>`); return; }
    const h = S.H(), cocok = (x, ...k) => k.some(y => String(x[y] || '').toLowerCase().includes(q));
    const g = [['Peluang', 'jelajah', h.Peluang.filter(x => cocok(x, 'judul', 'penyelenggara', 'teks_asli', 'url')).map(x => ['bukaPeluang', x.id, x.judul || x.url || 'Tanpa judul', x.penyelenggara])], ['Pelatihan', 'belajar', h.Pelatihan.filter(x => cocok(x, 'judul', 'penyelenggara', 'batch', 'nomor_sertifikat')).map(x => ['bukaPelatihan', x.id, x.judul, x.penyelenggara])],
      ['Tugas dan sesi', 'ceklis', [...h.Tugas.filter(x => cocok(x, 'judul', 'catatan')).map(x => ['ubahTugas', x.id, x.judul, x.tenggat ? relatif(x.tenggat, kini()) : x.status]), ...h.Sesi.filter(x => cocok(x, 'judul')).map(x => ['bukaSesi', x.id, x.judul, tgl(x.mulai)])]], ['Karya', 'brankas', h.Bukti.filter(x => cocok(x, 'judul', 'deskripsi', 'dampak')).map(x => ['bukaBukti', x.id, x.judul, tgl(x.tanggal)])], ['Alat', 'alat', h.Tools.filter(x => cocok(x, 'nama', 'fungsi')).map(x => ['bukaAlat', x.id, x.nama, x.fungsi])]].filter(x => x[2].length);
    pasang(out, g.length ? g.map(([n, i, a]) => html`<section class="sub"><h3>${n}</h3><ul class="daftar">${a.slice(0, 8).map(([ak, id, j, k]) => html`<li><button type="button" class="baris" data-aksi="${ak}" data-id="${id}" data-tutup><span class="tanda">${ikon(i)}</span><span class="baris-isi"><b>${j}</b><small>${k}</small></span></button></li>`)}</ul></section>`) : html`<p class="redup">Tidak ada yang cocok dengan "${inp.value.trim()}".</p>`);
  };
}

const NAMA_KOLOM = { judul: 'Judul', nama: 'Nama', status: 'Status', tenggat: 'Tenggat', selesai_pada: 'Selesai pada', arsip: 'Diarsipkan', nilai: 'Nilai', mulai: 'Mulai', selesai: 'Selesai', kehadiran: 'Kehadiran', nominal: 'Nominal', catatan: 'Catatan', penyelenggara: 'Penyelenggara', tunda_sampai: 'Ditunda sampai', url: 'Tautan', prioritas: 'Prioritas' };
let dialogBentrok = null;
export function bentrok() {
  if (dialogBentrok || !S.status.bentrok.length) return;
  const b = S.status.bentrok[0], v = x => x === true ? 'Ya' : x === false ? 'Tidak' : x === '' || x === undefined ? '(kosong)' : String(x).slice(0, 120);
  dialogBentrok = buka({
    judul: 'Data ini berubah di perangkat lain', isi: html`<p><b>${b.server.judul || b.server.nama || b.lembar}</b> sudah diubah dari perangkat lain sebelum perubahan Anda sampai. Pilih isi yang dipakai.</p>
      <div class="gulir-x"><table class="tabel"><thead><tr><th scope="col">Bagian</th><th scope="col">Versi terbaru</th><th scope="col">Perubahan Anda</th></tr></thead><tbody>${Object.keys(b.isi).filter(k => k !== 'url_kanonik').map(k => html`<tr><th scope="row">${NAMA_KOLOM[k] || k.replace(/_/g, ' ')}</th><td>${v(b.server[k])}</td><td>${v(b.isi[k])}</td></tr>`)}</tbody></table></div>
      <div class="dlg-aksi"><button type="button" class="tbl" data-pilih="server">Pakai versi terbaru</button><button type="button" class="tbl utama" data-pilih="saya">Pakai perubahan saya</button></div>`,
    tutup: () => { dialogBentrok = null; if (S.status.bentrok.length) setTimeout(bentrok, 50); }
  });
  let dipilih = false;
  dialogBentrok.el.addEventListener('click', e => { const p = e.target.dataset.pilih; if (!p) return; dipilih = true; S.selesaikanBentrok(b, p === 'saya'); dialogBentrok.tutup(); kabar(p === 'saya' ? 'Perubahan Anda dipakai.' : 'Versi terbaru dipakai.'); });
  // Menutup tanpa memilih berarti memakai versi terbaru, karena itulah yang tersimpan di server.
  dialogBentrok.el.addEventListener('close', () => { if (!dipilih) S.selesaikanBentrok(b, false); });
}

export async function lihatBerkas(id) {
  const d = buka({ judul: 'Berkas', kelas: 'berkas', isi: html`<p class="redup" role="status">Mengambil berkas dari Drive…</p>` });
  try {
    const b = await S.bukaBerkas(id); if (!b) throw new Error('Berkas tidak ditemukan di perangkat ini.');
    const u = URL.createObjectURL(b), pdf = b.type === 'application/pdf';
    pasang(d.badan, html`${pdf ? html`<p>Berkas PDF siap dibuka.</p>` : html`<img src="${u}" alt="Isi berkas">`}<div class="dlg-aksi">${pdf && html`<a class="tbl utama" href="${u}" target="_blank">${ikon('luar')} Buka PDF</a>`}<a class="tbl" href="${u}" download="GROW UP ${id.slice(0, 6)}.${{ 'application/pdf': 'pdf', 'image/png': 'png', 'image/webp': 'webp' }[b.type] || 'jpg'}">${ikon('unduh')} Unduh</a></div>`);
    d.el.addEventListener('close', () => setTimeout(() => URL.revokeObjectURL(u), 60000));
  } catch (e) { pasang(d.badan, html`<p>${e.message}</p><div class="dlg-aksi"><button type="button" class="tbl" data-tutup>Tutup</button></div>`); }
}

// ---------------- Pendaftaran aksi
aksi({
  tangkap: () => tangkap(), cari, notifikasi, tunda: d => tunda(d.lembar, d.id), lihatBerkas: d => lihatBerkas(d.id),
  bukaPeluang: d => detailPeluang(d.id), ubahPeluang: d => formPeluang(d.id), arsipPeluang: d => { arsipkan('Peluang', d.id, 'Peluang'); document.querySelector('dialog[open] [data-tutup]')?.click(); },
  statusPeluang: (d, el) => { S.ubah('Peluang', d.id, { status: el.value, terakhir_dicek: hariIni() }); kabar('Status: ' + el.value + '.'); },
  bukaPeluangUrl: d => { const p = S.satu('Peluang', d.id); open(p.url, '_blank', 'noopener'); S.ubah('Peluang', d.id, { terakhir_dicek: hariIni(), ...(p.status === 'Baru' ? { status: 'Direview' } : {}) }); },
  daftar: d => { const ada = S.semua('Pelatihan').some(x => x.peluang_id === d.id), id = S.daftarkan(d.id); document.querySelector('dialog[open] [data-tutup]')?.click(); kabar(ada ? 'Pelatihan ini sudah dibuat sebelumnya.' : 'Pelatihan dan checklist-nya dibuat.', { tombol: 'Buka', fn: () => pergi('#/belajar/' + id) }); },
  bukaPelatihan: d => pergi('#/belajar/' + d.id), tambahPelatihan: () => formPelatihan(), ubahPelatihan: d => formPelatihan(d.id), statusPelatihan: async (d, el) => { if (!await statusPelatihan(d.id, el.value)) el.value = S.satu('Pelatihan', d.id).status; },
  arsipPelatihan: d => { arsipkan('Pelatihan', d.id, 'Pelatihan'); pergi('#/belajar'); },
  tambahSesi: d => formSesi(d.id), ubahSesi: d => formSesi(null, d.id), bukaSesi: d => pergi('#/belajar/' + S.satu('Sesi', d.id).pelatihan_id + '/jadwal'),
  hadir: (d, el) => S.ubah('Sesi', d.id, { kehadiran: el.value, tunda_sampai: '' }),
  tambahTugas: d => formTugas(d.id ? { sumber_jenis: 'pelatihan', sumber_id: d.id, jenis: d.jenis || 'tugas' } : {}), ubahTugas: d => formTugas({}, d.id), statusTugas: (d, el) => S.ubahTugas(d.id, el.value),
  cekTugas: (d, el) => S.ubahTugas(d.id, el.checked ? 'Selesai' : 'Belum'), takBerlaku: d => { const t = S.satu('Tugas', d.id); S.ubahTugas(d.id, t.status === 'Tidak Berlaku' ? 'Belum' : 'Tidak Berlaku'); },
  kerjakan: d => { const t = S.satu('Tugas', d.id); if (t.status !== 'Dikerjakan') S.ubahTugas(d.id, 'Dikerjakan'); if (urlSah(t.tautan_kirim)) open(t.tautan_kirim, '_blank', 'noopener'); else formTugas({}, d.id); },
  selesai: d => { if (d.lembar === 'Tugas') S.ubahTugas(d.id, 'Selesai'); else if (d.lembar === 'Sesi') S.ubah('Sesi', d.id, { kehadiran: 'Hadir', tunda_sampai: '' }); else sudahCek(d.lembar, d.id); kabar('Selesai.', { tombol: 'Urungkan', fn: () => urungkan(d) }); },
  urungkan: d => urungkan(d), sudahCek: d => { sudahCek(d.lembar, d.id); kabar('Ditandai sudah dicek.'); },
  tambahBiaya: d => formBiaya(d.jenis, d.id), ubahBiaya: d => formBiaya(null, null, d.id), tambahAlat: () => formAlat(), ubahAlat: d => formAlat(d.id), bukaAlat: d => detailAlat(d.id),
  tambahBukti: d => formBukti(d.id ? { pelatihan_ids_json: JSON.stringify([d.id]) } : {}), bukaBukti: d => formBukti({}, d.id), sertifikat: d => formSertifikat(d.id),
  arsipData: d => arsipkan(d.lembar, d.id, d.nama), pulihkan: d => { S.pulihkan(d.lembar, d.id); kabar('Dipulihkan.'); },
  hapusPermanen: async d => {
    const x = S.satu(d.lembar, d.id), anak = d.lembar === 'Pelatihan' ? ['Sesi', 'Tugas', 'Biaya'].flatMap(n => S.semua(n).filter(y => (y.pelatihan_id || y.sumber_id) === d.id).map(y => [n, y.id])) : d.lembar === 'Tools' ? S.semua('Biaya').filter(y => y.sumber_id === d.id).map(y => ['Biaya', y.id]) : [];
    if (!await tanya({ judul: 'Hapus permanen?', teks: `"${x.judul || x.nama || 'Data ini'}"${anak.length ? ` beserta ${anak.length} data turunannya` : ''} akan dihapus dari spreadsheet dan tidak bisa dikembalikan dari aplikasi.`, ya: 'Hapus permanen', bahaya: true })) return;
    anak.forEach(([n, i]) => { S.arsipkan(n, i); S.hapusPermanen(n, i); }); S.hapusPermanen(d.lembar, d.id); kabar('Dihapus permanen.');
  }
});
function urungkan(d) { if (d.lembar === 'Tugas') S.ubahTugas(d.id, 'Belum'); else if (d.lembar === 'Sesi') S.ubah('Sesi', d.id, { kehadiran: 'Belum' }); else S.ubah(d.lembar, d.id, { terakhir_dicek: '', tunda_sampai: '' }); }
S.saatPesan((j, t) => { if (j === 'bentrok') bentrok(); else kabar(t, { jenis: j, lama: 7000 }); });
