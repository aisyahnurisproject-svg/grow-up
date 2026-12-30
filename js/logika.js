// Aturan bisnis murni. Tidak menyentuh layar atau jaringan, sehingga bisa diuji sendiri.
import { akhirTenggat, msLokal, selisihHari, tglWib, tambahBulan, tambahHari, parse } from './util.js';

export const CHECKLIST_AWAL = [['Daftar', true], ['Konfirmasi pendaftaran', true], ['Gabung grup', false], ['Cek akses kelas', true], ['Isi presensi', true], ['Ikuti semua sesi', true],
  ['Kerjakan tugas', true], ['Isi evaluasi', false], ['Unduh sertifikat', true], ['Rapikan catatan', false], ['Terapkan di kelas', false]];
export const TUGAS_BUKA = ['Belum', 'Dikerjakan', 'Ditunda'];
export const TUGAS_BERES = ['Selesai', 'Dikirim'];
export const PELUANG_BUKA = ['Baru', 'Direview', 'Tertarik', 'Ditunda'];
export const PELATIHAN_TUTUP = ['Selesai', 'Mundur', 'Batal'];

/** Data yang masih berlaku: bukan arsip dan induknya bukan arsip. */
export function hidup(D) {
  const a = n => (D[n] || []).filter(x => !x.arsip);
  const pel = new Map(a('Pelatihan').map(x => [x.id, x])), alat = new Map(a('Tools').map(x => [x.id, x])), plg = new Map(a('Peluang').map(x => [x.id, x]));
  const induk = x => !x.sumber_id || (x.sumber_jenis === 'tool' ? alat : x.sumber_jenis === 'peluang' ? plg : pel).has(x.sumber_id);
  return { Peluang: [...plg.values()], Pelatihan: [...pel.values()], Tools: [...alat.values()], Bukti: a('Bukti'), Master: a('Master'),
    Sesi: a('Sesi').filter(s => pel.has(s.pelatihan_id)), Tugas: a('Tugas').filter(induk), Biaya: a('Biaya').filter(induk), pel, alat, plg };
}

export const mulaiSesi = s => msLokal(s.mulai, s.zona_waktu);
export const selesaiSesi = s => s.selesai ? msLokal(s.selesai, s.zona_waktu) : mulaiSesi(s) + 36e5;

/** Terlewat dihitung, bukan disimpan: hanya bila tenggat terisi, sudah lewat, dan belum diputuskan. */
export function statusPeluang(p, kini) {
  if (!PELUANG_BUKA.includes(p.status) && p.status !== 'Terlewat') return p.status;
  if (p.tenggat && akhirTenggat(p.tenggat) < kini) return 'Terlewat';
  return p.status === 'Terlewat' ? 'Direview' : p.status;
}
export const terlambat = (t, kini) => TUGAS_BUKA.includes(t.status) && !!t.tenggat && akhirTenggat(t.tenggat) < kini;

export function progres(tugas) {
  const w = tugas.filter(t => t.wajib && t.status !== 'Tidak Berlaku' && t.status !== 'Batal');
  if (!w.length) return null;
  const n = w.filter(t => TUGAS_BERES.includes(t.status)).length;
  return { n, total: w.length, persen: Math.round(n / w.length * 100) };
}

/** Pengingat hari ini. Urutan: tugas terlambat, sesi hari ini, tenggat sampai H-3, akses/langganan sampai H-7. */
export function pengingat(H, kini) {
  const hari = tglWib(kini), a = [];
  const tunda = x => x.tunda_sampai && x.tunda_sampai > hari;
  for (const t of H.Tugas) {
    if (!t.tenggat) continue;
    const n = selisihHari(hari, t.tenggat), w = akhirTenggat(t.tenggat), ref = { lembar: 'Tugas', id: t.id, jenis: 'tugas', judul: t.judul, waktu: w, data: t };
    if (TUGAS_BERES.includes(t.status)) { if (t.selesai_pada && tglWib(Date.parse(t.selesai_pada)) === hari && n <= 3) a.push({ ...ref, prio: n < 0 ? 1 : 3, status: 'selesai' }); continue; }
    if (!TUGAS_BUKA.includes(t.status) || tunda(t)) continue;
    if (w < kini) a.push({ ...ref, prio: 1, status: 'terlambat' });
    else if (n <= 3) a.push({ ...ref, prio: 3, status: t.status === 'Dikerjakan' ? 'berjalan' : 'belum' });
  }
  for (const s of H.Sesi) {
    const m = mulaiSesi(s); if (tglWib(m) !== hari || ['Izin', 'Tidak Hadir'].includes(s.kehadiran)) continue;
    const ok = s.kehadiran === 'Hadir'; if (!ok && tunda(s)) continue;
    a.push({ lembar: 'Sesi', id: s.id, jenis: 'sesi', judul: s.judul, waktu: m, data: s, prio: 2, status: ok ? 'selesai' : m <= kini && kini < selesaiSesi(s) ? 'berjalan' : 'belum' });
  }
  for (const p of H.Peluang) {
    if (!p.tenggat) continue;
    const n = selisihHari(hari, p.tenggat), w = akhirTenggat(p.tenggat), ref = { lembar: 'Peluang', id: p.id, jenis: 'peluang', judul: p.judul || 'Peluang tanpa judul', waktu: w, data: p, prio: 3 };
    if (p.status === 'Terdaftar') { if (n >= 0 && n <= 3 && tglWib(Date.parse(p.diubah)) === hari) a.push({ ...ref, status: 'selesai' }); }
    else if (PELUANG_BUKA.includes(p.status) && w >= kini && n <= 3 && !tunda(p)) a.push({ ...ref, status: 'belum' });
  }
  const akhir = (x, lembar, jenis, judul, tanggal, batas) => {
    const n = selisihHari(hari, tanggal); if (n < 0 || n > batas) return;
    const cek = x.terakhir_dicek === hari; if (!cek && tunda(x)) return;
    a.push({ lembar, id: x.id, jenis, judul, waktu: akhirTenggat(tanggal), data: x, prio: 4, status: cek ? 'selesai' : 'belum', sisa: n });
  };
  for (const t of H.Tools) if (t.perpanjangan && t.status !== 'Berhenti') akhir(t, 'Tools', 'alat', t.nama, t.perpanjangan, t.status === 'Trial' ? 3 : 7);
  for (const p of H.Pelatihan) if (p.akses_akhir && !PELATIHAN_TUTUP.includes(p.status)) akhir(p, 'Pelatihan', 'akses', p.judul, p.akses_akhir, 7);
  a.sort((x, y) => x.prio - y.prio || x.waktu - y.waktu);
  const utama = a.slice(0, 4).sort((x, y) => x.waktu - y.waktu);
  return { semua: a, utama, lain: a.slice(4).filter(x => x.status !== 'selesai').length };
}

export function tugasPenting(H, kini, saring = () => true) {
  return H.Tugas.filter(t => TUGAS_BUKA.includes(t.status) && saring(t)).sort((a, b) => {
    const k = t => t.tenggat ? akhirTenggat(t.tenggat) : Infinity;
    return (k(a) === k(b) ? 0 : k(a) - k(b)) || (b.wajib - a.wajib) || (a.urutan || 0) - (b.urutan || 0);
  });
}
export const sesiBerikut = (H, kini, saring = () => true) => H.Sesi.filter(s => selesaiSesi(s) > kini && !['Hadir', 'Izin', 'Tidak Hadir'].includes(s.kehadiran) && saring(s)).sort((a, b) => mulaiSesi(a) - mulaiSesi(b));

export function bentrokSesi(sesi) {
  const s = sesi.filter(x => x.mulai).map(x => ({ x, a: mulaiSesi(x), b: selesaiSesi(x) })).sort((p, q) => p.a - q.a), id = new Set();
  for (let i = 0; i < s.length; i++) for (let j = i + 1; j < s.length && s[j].a < s[i].b; j++) { id.add(s[i].x.id); id.add(s[j].x.id); }
  return id;
}

/** Isi kalender dihitung dari sumbernya, tidak pernah disalin. */
export function kalender(H, dari, sampai) {
  const a = [], masuk = (tanggal, x) => { if (tanggal >= dari && tanggal <= sampai) a.push({ tanggal, ...x }); };
  for (const s of H.Sesi) if (s.mulai) masuk(tglWib(mulaiSesi(s)), { jenis: 'sesi', lembar: 'Sesi', id: s.id, judul: s.judul, waktu: mulaiSesi(s), data: s });
  for (const t of H.Tugas) if (t.tenggat && !['Batal', 'Tidak Berlaku'].includes(t.status)) masuk(t.tenggat.slice(0, 10), { jenis: 'tugas', lembar: 'Tugas', id: t.id, judul: t.judul, waktu: akhirTenggat(t.tenggat), data: t });
  for (const p of H.Peluang) if (p.tenggat && !['Terdaftar', 'Tidak Diikuti', 'Dibatalkan'].includes(p.status)) masuk(p.tenggat.slice(0, 10), { jenis: 'peluang', lembar: 'Peluang', id: p.id, judul: p.judul || 'Peluang tanpa judul', waktu: akhirTenggat(p.tenggat), data: p });
  for (const p of H.Pelatihan) { if (p.akses_mulai) masuk(p.akses_mulai.slice(0, 10), { jenis: 'akses', lembar: 'Pelatihan', id: p.id, judul: 'Akses dibuka: ' + p.judul, waktu: msLokal(p.akses_mulai), data: p }); if (p.akses_akhir) masuk(p.akses_akhir.slice(0, 10), { jenis: 'akses', lembar: 'Pelatihan', id: p.id, judul: 'Akses berakhir: ' + p.judul, waktu: akhirTenggat(p.akses_akhir), data: p }); }
  for (const t of H.Tools) if (t.perpanjangan && t.status !== 'Berhenti') masuk(t.perpanjangan.slice(0, 10), { jenis: 'alat', lembar: 'Tools', id: t.id, judul: (t.status === 'Trial' ? 'Trial berakhir: ' : 'Perpanjangan: ') + t.nama, waktu: akhirTenggat(t.perpanjangan), data: t });
  return a.sort((x, y) => x.tanggal < y.tanggal ? -1 : x.tanggal > y.tanggal ? 1 : x.waktu - y.waktu);
}

// ---- Laporan
/** Tepat waktu / semua tugas yang sudah jatuh tempo pada bulan itu. Pembagi nol berarti N/A (null). */
export function tepatWaktu(H, bulan, kini, saring = () => true) {
  const t = H.Tugas.filter(x => x.tenggat && x.tenggat.slice(0, 7) === bulan && !['Batal', 'Tidak Berlaku'].includes(x.status) && akhirTenggat(x.tenggat) < kini && saring(x));
  const n = t.filter(x => TUGAS_BERES.includes(x.status) && x.selesai_pada && Date.parse(x.selesai_pada) <= akhirTenggat(x.tenggat)).length;
  return { n, total: t.length, persen: t.length ? Math.round(n / t.length * 100) : null };
}
export const menitSesi = s => s.kehadiran !== 'Hadir' ? 0 : s.menit_aktual !== '' ? s.menit_aktual : s.selesai ? Math.max(0, Math.round((selesaiSesi(s) - mulaiSesi(s)) / 6e4)) : 0;
export function jamBelajar(H, bulan, saring = () => true) {
  const akhir = +tambahHari(tambahBulan(bulan, 1) + '-01', -1).slice(8), pekan = [[1, 7], [8, 14], [15, 21], [22, 28], [29, akhir]].filter(p => p[0] <= akhir).map(p => ({ label: p[0] === p[1] ? String(p[0]) : p[0] + '–' + p[1], menit: 0, dari: p[0], sampai: p[1] }));
  let menit = 0;
  for (const s of H.Sesi) {
    const t = tglWib(mulaiSesi(s)); if (t.slice(0, 7) !== bulan || !saring(s)) continue;
    const m = menitSesi(s), d = +t.slice(8); menit += m; const p = pekan.find(x => d >= x.dari && d <= x.sampai); if (p) p.menit += m;
  }
  return { menit, pekan };
}
export const karyaSelesai = (H, bulan) => H.Bukti.filter(b => b.status === 'Selesai' && b.tanggal.slice(0, 7) === bulan).sort((a, b) => a.tanggal < b.tanggal ? 1 : -1);
export const peluangTerlewat = (H, bulan, kini) => H.Peluang.filter(p => p.tenggat.slice(0, 7) === bulan && statusPeluang(p, kini) === 'Terlewat').length;

/** Aktual = bayar - refund, per mata uang. Tagihan yang belum dibayar dipisah. */
export function rekapBiaya(biaya) {
  const mu = {}, tagih = {};
  for (const b of biaya) {
    const m = b.mata_uang || 'IDR', x = mu[m] || (mu[m] = { bayar: 0, refund: 0, aktual: 0, belum: 0 }), k = [b.sumber_jenis, b.sumber_id, (b.komponen || '').trim().toLowerCase(), m].join('|');
    if (b.jenis === 'bayar') x.bayar += b.nominal; else if (b.jenis === 'refund') x.refund += b.nominal;
    if (b.jenis === 'tagihan') (tagih[k] = tagih[k] || { m, t: 0, b: 0 }).t += b.nominal; else if (b.jenis === 'bayar') (tagih[k] = tagih[k] || { m, t: 0, b: 0 }).b += b.nominal;
  }
  for (const m in mu) mu[m].aktual = mu[m].bayar - mu[m].refund;
  for (const k in tagih) mu[tagih[k].m].belum += Math.max(0, tagih[k].t - tagih[k].b);
  return mu;
}
export function biayaKategori(H, bulan, namaKategori) {
  const o = {};
  for (const b of H.Biaya) {
    if (b.jenis === 'tagihan' || b.tanggal.slice(0, 7) !== bulan) continue;
    const m = b.mata_uang || 'IDR', kat = b.sumber_jenis === 'tool' ? 'Alat dan langganan' : namaKategori((H.pel.get(b.sumber_id) || {}).kategori_id) || 'Tanpa kategori';
    (o[m] = o[m] || {})[kat] = (o[m][kat] || 0) + (b.jenis === 'refund' ? -b.nominal : b.nominal);
  }
  return Object.entries(o).map(([m, k]) => ({ m, total: Object.values(k).reduce((a, b) => a + b, 0), isi: Object.entries(k).sort((a, b) => b[1] - a[1]) }));
}
export function barisLaporan(H, f, namaKategori) {
  const akhir = {}; for (const s of H.Sesi) { const t = tglWib(mulaiSesi(s)); if (!akhir[s.pelatihan_id] || t > akhir[s.pelatihan_id]) akhir[s.pelatihan_id] = t; }
  return H.Pelatihan.map(p => ({ id: p.id, judul: p.judul, batch: p.batch, tanggal: p.tanggal_terbit || akhir[p.id] || p.akses_mulai.slice(0, 10) || tglWib(Date.parse(p.dibuat)), kategori_id: p.kategori_id, kategori: namaKategori(p.kategori_id) || '', penyelenggara: p.penyelenggara,
    status: p.status, sertifikat: p.status_sertifikat || 'Belum Ada', nomor: p.nomor_sertifikat, jp: p.jp, email: p.email_terdaftar, tautan: parse(p.tautan_json, []).map(x => x.url).join(' ') }))
    .filter(r => (!f.dari || r.tanggal >= f.dari) && (!f.sampai || r.tanggal <= f.sampai) && (!f.kategori || r.kategori_id === f.kategori) && (!f.penyelenggara || r.penyelenggara === f.penyelenggara) && (!f.status || r.status === f.status) && (!f.sertifikat || r.sertifikat === f.sertifikat))
    .sort((a, b) => a.tanggal < b.tanggal ? 1 : a.tanggal > b.tanggal ? -1 : a.judul.localeCompare(b.judul));
}
export const totalJp = baris => ({ jp: baris.reduce((a, r) => a + (r.jp === '' ? 0 : r.jp), 0), kosong: baris.filter(r => r.jp === '').length });
