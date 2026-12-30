// Data lokal lebih dulu, server menyusul.
// basis = salinan server. tampil = basis + perubahan yang masih mengantre. Halaman hanya membaca tampil.
import { api } from './api.js';
import { uuid, parse, tglWib } from './util.js';
import { CHECKLIST_AWAL, hidup } from './logika.js';

const LEMBAR = ['Pengaturan', 'Master', 'Peluang', 'Pelatihan', 'Sesi', 'Tugas', 'Biaya', 'Tools', 'Bukti'];
const KOLOM_BERKAS = { Peluang: 'file_id', Pelatihan: 'sertifikat_file_id', Bukti: 'file_id', Biaya: 'bukti_file_id' };
// Nilai awal tiap kolom teks supaya halaman tidak perlu memeriksa undefined.
const KOLOM = {
  Pengaturan: 'kunci nilai', Master: 'jenis nama urutan warna isi_json',
  Peluang: 'judul penyelenggara url url_kanonik teks_asli file_id kategori_id mode tenggat jenis_biaya biaya mata_uang prioritas status alasan terakhir_dicek tunda_sampai',
  Pelatihan: 'peluang_id judul penyelenggara batch tipe status email_terdaftar tautan_json akses_mulai akses_akhir status_sertifikat nomor_sertifikat jp tanggal_terbit sertifikat_file_id sertifikat_url kategori_id catatan terakhir_dicek tunda_sampai',
  Sesi: 'pelatihan_id judul mulai selesai zona_waktu lokasi tautan wajib kehadiran menit_aktual calendar_event_id tunda_sampai',
  Tugas: 'sumber_jenis sumber_id jenis judul wajib tenggat status selesai_pada tautan_kirim catatan urutan tunda_sampai',
  Biaya: 'sumber_jenis sumber_id jenis komponen nominal mata_uang tanggal bukti_file_id',
  Tools: 'nama fungsi url label_akun email_akun paket biaya mata_uang siklus mulai perpanjangan auto_renewal status keputusan terakhir_dicek tunda_sampai',
  Bukti: 'judul jenis tanggal status deskripsi url file_id pelatihan_ids_json skill_ids_json dampak'
};
const BOOL = ['wajib', 'auto_renewal'];

const basis = {}, tampil = {}, rev = {};
let antre = [], memoHidup = null, sibuk = false, ulang = 0, jamUlang, jamTunda;
export const status = { luring: navigator.onLine === false, sibuk: false, sisa: 0, terakhir: 0, galat: '', siap: false, bentrok: [] };

// ---- Kabar ke halaman
const pendengar = new Set();
export const dengar = fn => { pendengar.add(fn); return () => pendengar.delete(fn); };
let dijadwal = false;
function kabari(jenis = 'data') {
  if (jenis === 'data') memoHidup = null;
  status.sisa = antre.length;
  if (jenis !== 'data') { pendengar.forEach(f => f(jenis)); return; }
  if (dijadwal) return; dijadwal = true;
  queueMicrotask(() => { dijadwal = false; pendengar.forEach(f => f('data')); });
}
const pesan = new Set(); export const saatPesan = fn => pesan.add(fn); const kirimPesan = (...a) => pesan.forEach(f => f(...a));

// ---- IndexedDB
let db = null;
const bukaDb = () => new Promise((ok, no) => { const r = indexedDB.open('growup', 1); r.onupgradeneeded = () => { r.result.createObjectStore('lembar'); r.result.createObjectStore('antre', { keyPath: 'rid' }); r.result.createObjectStore('berkas'); }; r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const tx = (toko, mode, fn) => new Promise((ok, no) => { if (!db) return ok(null); const t = db.transaction(toko, mode), r = fn(t.objectStore(toko)); t.oncomplete = () => ok(r && r.result); t.onerror = t.onabort = () => no(t.error); }).catch(e => { console.warn('IndexedDB', e); return null; });
const saluran = 'BroadcastChannel' in window ? new BroadcastChannel('growup') : null;

export async function muatLokal() {
  LEMBAR.forEach(n => { basis[n] = new Map(); tampil[n] = new Map(); });
  try { db = await bukaDb(); } catch { db = null; } // mode privat: tetap jalan tanpa simpanan
  const [k, v, a] = await Promise.all([tx('lembar', 'readonly', s => s.getAllKeys()), tx('lembar', 'readonly', s => s.getAll()), tx('antre', 'readonly', s => s.getAll())]);
  (k || []).forEach((n, i) => { if (!basis[n]) return; basis[n] = new Map(v[i].baris.map(o => [o.id, o])); rev[n] = v[i].rev; });
  antre = (a || []).sort((x, y) => x.urut - y.urut);
  LEMBAR.forEach(susun);
  status.siap = Object.keys(rev).length > 0; kabari();
  return status.siap;
}
export async function bersihkan() {
  LEMBAR.forEach(n => { basis[n] = new Map(); tampil[n] = new Map(); delete rev[n]; }); antre = []; mini.forEach(u => u && URL.revokeObjectURL(u)); mini.clear();
  status.siap = false; status.terakhir = 0; status.bentrok = []; clearTimeout(jamUlang); clearTimeout(jamTunda);
  await Promise.all(['lembar', 'antre', 'berkas'].map(t => tx(t, 'readwrite', s => s.clear()))); kabari();
}
if (saluran) saluran.onmessage = async e => { if (e.data === 'keluar') location.reload(); else if (e.data === 'ubah' && !sibuk) await muatLokal(); };
export const kabariTabLain = m => saluran && saluran.postMessage(m);

// ---- Menyusun tampilan
function susun(n) { const m = new Map(); basis[n].forEach((o, id) => m.set(id, o)); tampil[n] = m; for (const op of antre) if (op.lembar === n || op.op === 'daftar') terapkan(op, n); }
function kosong(n) { const o = {}; KOLOM[n].split(' ').forEach(k => { o[k] = BOOL.includes(k) ? false : ''; }); return o; }
function terapkan(op, hanya) {
  const kini = op.waktu, T = n => !hanya || hanya === n ? tampil[n] : null, m = T(op.lembar), o = m && m.get(op.id);
  if (op.op === 'tambah') { if (m && !o) m.set(op.id, { ...kosong(op.lembar), ...op.isi, id: op.id, dibuat: kini, diubah: kini, versi: 1, arsip: false, _tunggu: true }); }
  else if (op.op === 'ubah') { if (o) m.set(op.id, { ...o, ...op.isi, versi: o.versi + 1, diubah: kini, _tunggu: true }); }
  else if (op.op === 'arsip' || op.op === 'pulih') { if (o) m.set(op.id, { ...o, arsip: op.op === 'arsip', versi: o.versi + 1, diubah: kini, _tunggu: true }); }
  else if (op.op === 'hapus') { if (m) m.delete(op.id); }
  else if (op.op === 'berkas') { if (o) m.set(op.id, { ...o, [KOLOM_BERKAS[op.lembar]]: 'lokal:' + op.rid }); }
  else if (op.op === 'daftar') {
    const P = T('Peluang'), L = T('Pelatihan'), G = T('Tugas'), p = tampil.Peluang.get(op.id); if (!p) return;
    if (L && ![...L.values()].some(x => x.peluang_id === op.id)) L.set(op.isi.pelatihan_id, { ...kosong('Pelatihan'), peluang_id: p.id, judul: p.judul || 'Pelatihan tanpa judul', penyelenggara: p.penyelenggara, status: 'Terdaftar', status_sertifikat: 'Belum Ada', kategori_id: p.kategori_id, tipe: p.mode, tautan_json: p.url ? JSON.stringify([{ label: 'Halaman info', url: p.url }]) : '[]', id: op.isi.pelatihan_id, dibuat: kini, diubah: kini, versi: 1, arsip: false, _tunggu: true });
    if (G) op.isi.cek.forEach((c, i) => { const s = i === 0 && /^daftar$/i.test(c[0]); if (!G.has(op.isi.tugas_ids[i])) G.set(op.isi.tugas_ids[i], { ...kosong('Tugas'), sumber_jenis: 'pelatihan', sumber_id: op.isi.pelatihan_id, jenis: 'checklist', judul: c[0], wajib: !!c[1], status: s ? 'Selesai' : 'Belum', selesai_pada: s ? kini : '', urutan: i + 1, id: op.isi.tugas_ids[i], dibuat: kini, diubah: kini, versi: 1, arsip: false, _tunggu: true }); });
    if (P) P.set(op.id, { ...P.get(op.id), status: 'Terdaftar', versi: p.versi + 1, diubah: kini, _tunggu: true });
  }
}

// ---- Membaca
export const semua = n => [...tampil[n].values()];
export const satu = (n, id) => tampil[n] && tampil[n].get(id);
export const H = () => memoHidup || (memoHidup = hidup(Object.fromEntries(LEMBAR.map(n => [n, semua(n)]))));
export const atur = (k, d = '') => { const o = tampil.Pengaturan && tampil.Pengaturan.get('set.' + k); return o && !o.arsip ? o.nilai : d; };
export const kategori = () => H().Master.filter(x => x.jenis === 'kategori').sort((a, b) => (a.urutan || 0) - (b.urutan || 0) || a.nama.localeCompare(b.nama));
export const namaKategori = id => id ? ((satu('Master', id) || {}).nama || '') : '';
export const checklistAwal = () => { const t = H().Master.filter(x => x.jenis === 'template').sort((a, b) => (a.urutan || 0) - (b.urutan || 0))[0]; const a = t && parse(t.isi_json, null); return { id: t && t.id, isi: Array.isArray(a) ? a.filter(x => x && x[0]) : CHECKLIST_AWAL }; };

// ---- Menulis (langsung tampak, lalu mengantre)
let urut = 0;
function masukkan(op) {
  op = { rid: uuid(), urut: Date.now() * 1000 + (urut++ % 1000), waktu: new Date().toISOString(), ...op };
  antre.push(op); terapkan(op); tx('antre', 'readwrite', s => s.put(op)); kabari();
  clearTimeout(jamTunda); jamTunda = setTimeout(sinkronkan, 250);
  return op;
}
export function tambah(n, isi, id = uuid()) { masukkan({ lembar: n, op: 'tambah', id, isi }); return id; }
export function ubah(n, id, isi) {
  const o = satu(n, id); if (!o) return;
  const beda = Object.fromEntries(Object.entries(isi).filter(([k, v]) => o[k] !== v));
  if (Object.keys(beda).length) masukkan({ lembar: n, op: 'ubah', id, versi: o.versi, isi: beda });
}
export const arsipkan = (n, id) => { const o = satu(n, id); if (o && !o.arsip) masukkan({ lembar: n, op: 'arsip', id, versi: o.versi }); };
export const pulihkan = (n, id) => { const o = satu(n, id); if (o && o.arsip) masukkan({ lembar: n, op: 'pulih', id, versi: o.versi }); };
export const hapusPermanen = (n, id) => { if (satu(n, id)) masukkan({ lembar: n, op: 'hapus', id }); };
export function simpanAtur(k, v) { const id = 'set.' + k; if (satu('Pengaturan', id)) ubah('Pengaturan', id, { nilai: v }); else tambah('Pengaturan', { kunci: k, nilai: v }, id); }
/** Tepat satu pelatihan per peluang. Klik kedua mengembalikan yang sudah ada. */
export function daftarkan(peluangId) {
  const ada = semua('Pelatihan').find(x => x.peluang_id === peluangId); if (ada) return ada.id;
  const cek = checklistAwal().isi, pelatihan_id = uuid();
  masukkan({ lembar: 'Peluang', op: 'daftar', id: peluangId, isi: { pelatihan_id, tugas_ids: cek.map(() => uuid()), cek } });
  return pelatihan_id;
}
export function ubahTugas(id, st) {
  const t = satu('Tugas', id); if (!t || t.status === st) return;
  const beres = st === 'Selesai' || st === 'Dikirim', isi = { status: st, tunda_sampai: '' };
  // Waktu kirim dipertahankan saat tugas yang sudah dikirim ditandai selesai.
  isi.selesai_pada = beres ? (t.selesai_pada && t.status === 'Dikirim' ? t.selesai_pada : new Date().toISOString()) : '';
  ubah('Tugas', id, isi);
}

// ---- Berkas
const mini = new Map(), mintaMini = new Set();
export async function lampirkan(n, id, berkas) {
  const rid = uuid(); await tx('berkas', 'readwrite', s => s.put(berkas, 'lokal:' + rid));
  if (/^image\//.test(berkas.type)) mini.set('lokal:' + rid, URL.createObjectURL(berkas));
  masukkan({ rid, lembar: n, op: 'berkas', id, nama: berkas.name || 'berkas', isi: db ? undefined : berkas });
}
const keB64 = b => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.slice(r.result.indexOf(',') + 1)); r.onerror = no; r.readAsDataURL(b); });
const dariB64 = (s, mime) => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return new Blob([a], { type: mime }); };
/** URL gambar mini. Mengembalikan '' bila belum ada, lalu memberi kabar setelah terunduh. */
export function gambarMini(id) {
  if (!id) return ''; if (mini.has(id)) return mini.get(id) || '';
  if (!mintaMini.size) setTimeout(ambilMini, 60); mintaMini.add(id); return '';
}
async function ambilMini() {
  const id = [...mintaMini]; mintaMini.clear(); const kurang = [];
  for (const i of id) { const b = await tx('berkas', 'readonly', s => s.get(i.startsWith('lokal:') ? i : 'mini:' + i)); if (b) mini.set(i, /^image\//.test(b.type) ? URL.createObjectURL(b) : ''); else if (i.startsWith('lokal:')) mini.set(i, ''); else kurang.push(i); }
  if (id.length > kurang.length) kabari();
  for (let i = 0; i < kurang.length; i += 12) try {
    const r = await api('berkas.mini', { file_ids: kurang.slice(i, i + 12) });
    for (const [k, v] of Object.entries(r.mini)) { if (!v) { mini.set(k, ''); continue; } const b = dariB64(v.b64, v.mime); mini.set(k, URL.createObjectURL(b)); tx('berkas', 'readwrite', s => s.put(b, 'mini:' + k)); }
    kabari();
  } catch { /* gambar mini tidak wajib */ }
}
export async function bukaBerkas(id) {
  if (id.startsWith('lokal:')) return tx('berkas', 'readonly', s => s.get(id));
  const ada = await tx('berkas', 'readonly', s => s.get('utuh:' + id)); if (ada) return ada;
  const r = await api('berkas.ambil', { file_id: id }), b = dariB64(r.b64, r.mime); tx('berkas', 'readwrite', s => s.put(b, 'utuh:' + id)); return b;
}

// ---- Sinkron
function serap(L) {
  for (const [n, x] of Object.entries(L || {})) {
    if (!basis[n]) continue;
    const m = x.tambalan ? basis[n] : new Map();
    x.baris.forEach(b => { const o = {}; x.kolom.forEach((k, i) => { o[k] = b[i]; }); m.set(o.id, o); });
    (x.hapus || []).forEach(id => m.delete(id));
    basis[n] = m; rev[n] = x.rev; tx('lembar', 'readwrite', s => s.put({ rev: x.rev, baris: [...m.values()] }, n));
  }
}
const lepas = rid => { antre = antre.filter(o => o.rid !== rid); tx('antre', 'readwrite', s => s.delete(rid)); };
const kunciTab = fn => navigator.locks ? navigator.locks.request('growup-sinkron', fn) : fn();

let berjalan = null;
export async function sinkronkan(opsi = {}) {
  if (!localStorage.getItem('gu.token')) return;
  if (sibuk) { if (!opsi.lempar && !opsi.segar) { ulang = 1; return; } await berjalan.catch(() => {}); return sinkronkan(opsi); }
  berjalan = jalankan(opsi); return berjalan;
}
async function jalankan(opsi) {
  sibuk = status.sibuk = true; clearTimeout(jamUlang); kabari('status');
  try {
    await kunciTab(async () => {
      let putaran = 0;
      do {
        ulang = 0;
        const awal = antre[0];
        if (awal && awal.op === 'berkas') await unggah(awal);
        else {
          const ops = []; for (const o of antre) { if (o.op === 'berkas' || ops.length >= 40) break; ops.push(o); }
          const r = ops.length ? await api('sinkron', { rev, ops: ops.map(o => ({ rid: o.rid, lembar: o.lembar, op: o.op, id: o.id, versi: o.versi, paksa: o.paksa, isi: o.op === 'daftar' ? { pelatihan_id: o.isi.pelatihan_id, tugas_ids: o.isi.tugas_ids } : o.isi })) })
            : await api('bootstrap', { rev, segar: opsi.segar });
          (r.hasil || []).forEach(h => {
            const op = ops.find(o => o.rid === h.rid); lepas(h.rid);
            if (h.ok || !op) return;
            if (h.kode === 'BENTROK') catatBentrok(op, h.baris); else kirimPesan('galat', h.pesan);
          });
          (r.peringatan || []).forEach(p => kirimPesan('awas', p));
          serap(r.lembar);
        }
        LEMBAR.forEach(susun); status.siap = true; status.terakhir = Date.now(); status.galat = ''; kabari();
      } while ((antre.length || ulang) && ++putaran < 30);
    });
    status.luring = false; gagalKe = 0; kabariTabLain('ubah');
  } catch (e) {
    status.galat = e.message; status.luring = e.kode === 'JARINGAN';
    if (['JARINGAN', 'SIBUK', 'GALAT_SERVER'].includes(e.kode) || !e.kode) { const t = [4, 10, 30, 60][Math.min(3, gagalKe++)] * 1000; jamUlang = setTimeout(sinkronkan, t); }
    if (!e.kode) console.error(e);
    if (opsi.lempar) throw e;
  } finally { sibuk = status.sibuk = false; kabari('status'); }
}
let gagalKe = 0;
async function unggah(op) {
  const b = op.isi || await tx('berkas', 'readonly', s => s.get('lokal:' + op.rid));
  if (!b) { lepas(op.rid); kirimPesan('galat', 'Berkas "' + op.nama + '" tidak ditemukan di perangkat ini.'); return; }
  try {
    const r = await api('berkas.unggah', { nama: op.nama, b64: await keB64(b), tujuan: { lembar: op.lembar, id: op.id }, rev }, { rid: op.rid, batas: 120000 });
    if (mini.get('lokal:' + op.rid)) mini.set(r.file_id, mini.get('lokal:' + op.rid));
    tx('berkas', 'readwrite', s => { s.put(b, 'utuh:' + r.file_id); return s.delete('lokal:' + op.rid); });
    lepas(op.rid); serap(r.lembar);
  } catch (e) { if (['JARINGAN', 'SIBUK', 'GALAT_SERVER', 'SESI_HABIS'].includes(e.kode)) throw e; lepas(op.rid); kirimPesan('galat', e.message); }
}
function catatBentrok(op, server) {
  const ada = status.bentrok.find(b => b.lembar === op.lembar && b.id === op.id), isi = op.op === 'arsip' ? { arsip: true } : op.op === 'pulih' ? { arsip: false } : op.isi;
  if (ada) { Object.assign(ada.isi, isi); ada.server = server; } else status.bentrok.push({ lembar: op.lembar, id: op.id, isi: { ...isi }, server });
  kirimPesan('bentrok');
}
export function selesaikanBentrok(b, pakaiSaya) {
  status.bentrok = status.bentrok.filter(x => x !== b);
  if (pakaiSaya) { const o = satu(b.lembar, b.id), { arsip, ...isi } = b.isi; if (!o) return; if (Object.keys(isi).length) masukkan({ lembar: b.lembar, op: 'ubah', id: b.id, versi: o.versi, isi, paksa: true }); if (arsip !== undefined) (arsip ? arsipkan : pulihkan)(b.lembar, b.id); }
  kabari();
}
addEventListener('online', () => { status.luring = false; sinkronkan(); });
addEventListener('offline', () => { status.luring = true; kabari('status'); });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && Date.now() - status.terakhir > 45000) sinkronkan(); });
setInterval(() => { if (document.visibilityState === 'visible' && Date.now() - status.terakhir > 240000) sinkronkan(); }, 60000);
