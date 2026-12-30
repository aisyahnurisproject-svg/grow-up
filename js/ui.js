import { html, mentah, uuid, urlSah, parse } from './util.js';
import { ikon } from './ikon.js';
import * as S from './simpan.js';

// ---- Aksi: satu pendengar untuk semua tombol ber-atribut data-aksi
const AKSI = {};
export const aksi = o => Object.assign(AKSI, o);
document.addEventListener('click', e => { const t = e.target.closest('[data-aksi]'); if (!t || t.disabled) return; const f = AKSI[t.dataset.aksi]; if (f) { if (t.tagName !== 'INPUT') e.preventDefault(); f(t.dataset, t, e); } });
document.addEventListener('change', e => { const t = e.target.closest('[data-ganti]'); if (t && AKSI[t.dataset.ganti]) AKSI[t.dataset.ganti](t.dataset, t, e); });
document.addEventListener('input', e => { const t = e.target.closest('[data-ketik]'); if (t && AKSI[t.dataset.ketik]) AKSI[t.dataset.ketik](t.dataset, t, e); });

export const pasang = (el, isi) => { el.innerHTML = String(isi); };
/** Gambar ulang tanpa kehilangan fokus dan posisi kursor. */
export function gambarUlang(el, isi) {
  const f = document.activeElement, di = f && f !== document.body && el.contains(f), kunci = di && (f.id ? '#' + CSS.escape(f.id) : f.dataset.fk ? `[data-fk="${CSS.escape(f.dataset.fk)}"]` : null), sel = di && 'selectionStart' in f && f.type !== 'date' ? [f.selectionStart, f.selectionEnd] : null;
  pasang(el, isi); tengahkan(el);
  if (kunci) { const b = el.querySelector(kunci); if (b) { b.focus({ preventScroll: true }); try { if (sel) b.setSelectionRange(...sel); } catch { /* jenis input tanpa seleksi */ } } }
}

/** Tab yang sedang aktif selalu terlihat, walau barisnya bisa digeser. */
function tengahkan(el) {
  el.querySelectorAll('.tab, .segmen').forEach(b => { if (b.scrollWidth <= b.clientWidth) return; const a = b.querySelector('[aria-current], [aria-pressed=true]'); if (a) b.scrollLeft += a.getBoundingClientRect().left - b.getBoundingClientRect().left - (b.clientWidth - a.offsetWidth) / 2; });
}

// ---- Kabar singkat
export function kabar(teks, o = {}) {
  const w = document.getElementById('kabar'), d = document.createElement('div');
  d.className = 'kabar ' + (o.jenis || ''); d.setAttribute('role', o.jenis === 'galat' ? 'alert' : 'status');
  pasang(d, html`${ikon(o.jenis === 'galat' || o.jenis === 'awas' ? 'awas' : 'centangbulat')}<span>${teks}</span>${o.tombol && html`<button type="button" class="tbl-teks">${o.tombol}</button>`}`);
  const tutup = () => { d.classList.add('pergi'); setTimeout(() => d.remove(), 180); };
  if (o.tombol) d.querySelector('button').onclick = () => { o.fn(); tutup(); };
  while (w.children.length > 2) w.firstChild.remove();
  // <dialog> modal menutupi elemen lain, jadi kabar ikut dipindah ke dialog teratas.
  const atas = [...document.querySelectorAll('dialog[open]:not(.pergi)')].pop(); (atas || document.body).append(w); w.append(d);
  setTimeout(tutup, o.lama || (o.tombol || o.jenis === 'galat' ? 6500 : 3200));
}

// ---- Dialog (elemen <dialog> bawaan: fokus terkurung, Escape menutup, fokus kembali ke pemicu)
export function buka({ judul, isi, kelas = 'tengah', hidup = false, tutup, label }) {
  const d = document.createElement('dialog'), idj = 'dj' + uuid().slice(0, 6); d.className = 'dlg ' + kelas; d.setAttribute('aria-labelledby', idj);
  const J = () => typeof judul === 'function' ? judul() : judul, I = () => typeof isi === 'function' ? isi() : isi;
  pasang(d, html`<div class="dlg-kotak"><header class="dlg-atas"><h2 id="${idj}">${J()}</h2><button type="button" class="tbl-ikon" data-tutup aria-label="${label || 'Tutup'}">${ikon('tutup')}</button></header><div class="dlg-isi">${I()}</div></div>`);
  document.body.append(d); const badan = d.querySelector('.dlg-isi');
  let lepas = null, sudah = false;
  const akhiri = () => { if (sudah) return; sudah = true; if (lepas) lepas(); const w = document.getElementById('kabar'); if (d.contains(w)) document.body.append(w); d.classList.add('pergi'); setTimeout(() => { if (d.contains(w)) document.body.append(w); d.close(); d.remove(); if (tutup) tutup(); }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 150); };
  if (hidup) lepas = S.dengar(j => { if (j !== 'data') return; const x = I(); if (x === null) return akhiri(); d.querySelector('h2').textContent = String(J()); gambarUlang(badan, x); });
  d.addEventListener('cancel', e => { e.preventDefault(); akhiri(); });
  d.addEventListener('mousedown', e => { if (e.target === d) akhiri(); });
  d.addEventListener('click', e => { if (e.target.closest('[data-tutup]')) akhiri(); });
  d.showModal(); const f = badan.querySelector('[autofocus]'); if (f) f.focus();
  return { el: d, badan, tutup: akhiri, gambar: () => gambarUlang(badan, I()) };
}
export function tanya({ judul, teks, ya = 'Lanjutkan', bahaya, tidak = 'Batal' }) {
  return new Promise(ok => {
    let jawab = false; const d = buka({ judul, isi: html`<p>${teks}</p><div class="dlg-aksi"><button type="button" class="tbl" data-tutup>${tidak}</button><button type="button" class="tbl ${bahaya ? 'bahaya' : 'utama'}" data-ya>${ya}</button></div>`, tutup: () => ok(jawab) });
    d.el.querySelector('[data-ya]').onclick = () => { jawab = true; d.tutup(); };
  });
}

// ---- Formulir
const opsi = (o, v) => o.map(x => { const [a, b] = Array.isArray(x) ? x : [x, x || 'Belum diisi']; return html`<option value="${a}" ${a === v && mentah('selected')}>${b}</option>`; });
function medanHtml(m, v, id) {
  const ket = m.k ? id + 'k' : '', bersama = mentah(`id="${id}" name="${m.n}" aria-describedby="${ket} ${id}g"${m.w ? ' required' : ''}`), nilai = v[m.n] ?? '';
  let x;
  if (m.t === 'area') x = html`<textarea ${bersama} rows="${m.baris || 3}" placeholder="${m.p || ''}" ${m.fokus && mentah('autofocus')}>${nilai}</textarea>`;
  else if (m.t === 'pilih') x = html`<div class="pilih"><select ${bersama}>${opsi(m.o, nilai)}</select>${ikon('cbawah', 16)}</div>`;
  else if (m.t === 'cek') return html`<label class="medan saklar-baris ${m.lebar || ''}"><span><b>${m.l}</b>${m.k && html`<small id="${ket}">${m.k}</small>`}</span><input type="checkbox" role="switch" class="saklar" ${bersama} ${nilai && mentah('checked')}></label>`;
  else if (m.t === 'tenggat') x = html`<div class="dua"><input type="date" ${bersama} value="${String(nilai).slice(0, 10)}"><input type="time" name="${m.n}__jam" aria-label="${m.l}, jam" value="${String(nilai).slice(11)}"></div>`;
  else if (m.t === 'berkas') x = html`<label class="unggah"><input type="file" ${bersama} accept="image/jpeg,image/png,image/webp,application/pdf">${ikon('unggah', 24)}<span data-nama>${v[m.n] ? 'Berkas sudah ada. Pilih untuk mengganti.' : m.p || 'Pilih atau letakkan berkas di sini'}</span></label>`;
  else if (m.t === 'tautan') x = html`<div class="daftar-tautan" id="${id}" data-tautan="${m.n}">${(Array.isArray(nilai) ? nilai : parse(nilai, [])).map(barisTautan)}</div><button type="button" class="tbl kecil" data-tambah-tautan>${ikon('tambah', 16)} Tambah tautan</button>`;
  else x = html`<input ${bersama} type="${{ url: 'url', email: 'email', tgl: 'date', jam: 'time', angka: 'text' }[m.t] || 'text'}" ${m.t === 'angka' && mentah('inputmode="numeric" pattern="[0-9.]*"')} ${m.t === 'email' && mentah('autocomplete="email"')} value="${m.t === 'angka' && nilai !== '' ? Number(nilai).toLocaleString('id-ID') : nilai}" placeholder="${m.p || ''}" ${m.fokus && mentah('autofocus')}>`;
  return html`<div class="medan ${m.lebar || ''}"><label for="${id}">${m.l}${!m.w && m.ops && html` <em>(opsional)</em>`}</label>${x}${m.k && html`<small id="${ket}">${m.k}</small>`}<small class="galat" id="${id}g" hidden></small></div>`;
}
const barisTautan = (t = {}) => html`<div class="baris-tautan"><input type="text" aria-label="Nama tautan" placeholder="Zoom, LMS, Grup WA" value="${t.label || ''}"><input type="url" aria-label="Alamat tautan" placeholder="https://" value="${t.url || ''}"><button type="button" class="tbl-ikon" data-hapus-tautan aria-label="Hapus tautan ini">${ikon('tutup', 18)}</button></div>`;

/** medan: [{ n, l, t, w, k, p, o, lebar }]. simpan(isi, berkas) boleh mengembalikan false untuk menahan dialog. */
export function formulir({ judul, medan, nilai = {}, kirim = 'Simpan', simpan, kelas = 'sisi', sisipan, bawah }) {
  const pre = 'f' + uuid().slice(0, 5);
  const d = buka({ judul, kelas, isi: html`<form novalidate class="form">${medan.map((m, i) => m.html ? m.html : medanHtml(m, nilai, pre + i))}<div class="form-sisip">${sisipan}</div><div class="dlg-aksi">${bawah}<button type="submit" class="tbl utama">${kirim}</button></div></form>` });
  const f = d.el.querySelector('form'), cari = n => medan.findIndex(m => m.n === n);
  const galat = (n, t) => { const i = cari(n), g = document.getElementById(pre + i + 'g'), e = document.getElementById(pre + i); if (!g) { kabar(t, { jenis: 'galat' }); return; } g.textContent = t || ''; g.hidden = !t; if (t) { e.setAttribute('aria-invalid', 'true'); e.focus(); } else e.removeAttribute('aria-invalid'); };
  f.addEventListener('click', e => { const t = e.target.closest('[data-tambah-tautan]'), h = e.target.closest('[data-hapus-tautan]'); if (t) { const w = f.querySelector('.daftar-tautan'), x = document.createElement('div'); pasang(x, barisTautan()); w.append(x.firstElementChild); w.lastElementChild.querySelector('input').focus(); } if (h) h.parentElement.remove(); });
  f.addEventListener('change', e => { if (e.target.type === 'file') { const n = e.target.closest('.unggah').querySelector('[data-nama]'); n.textContent = e.target.files[0] ? e.target.files[0].name : 'Pilih berkas'; } });
  f.addEventListener('input', e => { const m = medan.find(x => x.t === 'angka' && x.n === e.target.name); if (m) { const s = e.target.value.replace(/\D/g, ''); e.target.value = s ? Number(s).toLocaleString('id-ID') : ''; } });
  ['dragover', 'drop'].forEach(k => f.addEventListener(k, e => { const u = e.target.closest && e.target.closest('.unggah'); if (!u) return; e.preventDefault(); if (k === 'drop' && e.dataTransfer.files[0]) { const i = u.querySelector('input'); i.files = e.dataTransfer.files; i.dispatchEvent(new Event('change', { bubbles: true })); } }));
  const baca = () => {
    const isi = {}, berkas = {}; let sah = true;
    for (const m of [...medan].reverse()) {
      if (m.html) continue; const e = f.elements[m.n]; galat2(m.n);
      let v;
      if (m.t === 'tautan') { v = [...f.querySelectorAll('.baris-tautan')].map(r => { const [a, b] = r.querySelectorAll('input'); return { label: a.value.trim(), url: b.value.trim() }; }).filter(x => x.url || x.label); if (v.some(x => !urlSah(x.url))) { galat(m.n, 'Setiap tautan harus diawali https:// atau http://'); sah = false; } isi[m.n] = JSON.stringify(v.map(x => ({ label: x.label || 'Tautan', url: x.url }))); continue; }
      if (m.t === 'berkas') { const b = e.files[0]; if (b) { if (!/^(image\/(jpeg|png|webp)|application\/pdf)$/.test(b.type)) { galat(m.n, 'Format harus JPG, PNG, WebP, atau PDF.'); sah = false; } else if (b.size > 5 * 1048576 && b.type === 'application/pdf') { galat(m.n, 'PDF melebihi 5 MB. Unggah ke Drive lalu tempel tautannya.'); sah = false; } berkas[m.n] = b; } continue; }
      if (m.t === 'cek') { isi[m.n] = e.checked; continue; }
      v = e.value.trim();
      if (m.t === 'tenggat') { const j = f.elements[m.n + '__jam'].value; if (v && j) v += 'T' + j; if (!v && j) { galat(m.n, 'Isi tanggalnya juga.'); sah = false; } }
      if (m.t === 'angka') v = v === '' ? '' : Number(v.replace(/\D/g, ''));
      if (m.w && v === '') { galat(m.n, m.l + ' belum diisi.'); sah = false; }
      if (m.t === 'url' && v && !urlSah(v)) { galat(m.n, 'Tautan harus diawali https:// atau http://'); sah = false; }
      isi[m.n] = v;
    }
    return sah ? { isi, berkas } : null;
  };
  const galat2 = n => { const i = cari(n), g = document.getElementById(pre + i + 'g'), e = document.getElementById(pre + i); if (g) g.hidden = true; if (e) e.removeAttribute('aria-invalid'); };
  f.addEventListener('submit', async e => {
    e.preventDefault(); const h = baca(); if (!h) return; const b = f.querySelector('[type=submit]'); b.disabled = true;
    try { const r = await simpan(h.isi, h.berkas, { galat, dialog: d, form: f }); if (r !== false) d.tutup(); } catch (x) { console.error(x); kabar(x.message, { jenis: 'galat' }); } finally { b.disabled = false; }
  });
  return { ...d, form: f, baca, galat };
}
/** Foto besar diperkecil di perangkat supaya unggah cepat dan di bawah 5 MB. */
export async function kecilkan(b) {
  if (!/^image\//.test(b.type) || b.size < 900000) return b;
  try {
    const g = await createImageBitmap(b), s = Math.min(1, 2200 / Math.max(g.width, g.height)), c = document.createElement('canvas'); c.width = Math.round(g.width * s); c.height = Math.round(g.height * s);
    c.getContext('2d').drawImage(g, 0, 0, c.width, c.height); const h = await new Promise(o => c.toBlob(o, 'image/jpeg', 0.86));
    return h && h.size < b.size ? new File([h], b.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' }) : b;
  } catch { return b; }
}

// ---- Potongan tampilan bersama
export const kosong = (gbr, judul, teks, tombol) => html`<div class="kosong">${gbr && html`<span class="kosong-gbr" data-gbr="${gbr}" aria-hidden="true"></span>`}<h3>${judul}</h3><p>${teks}</p>${tombol}</div>`;
export const STATUS_WARNA = { Selesai: 'ok', Diterima: 'ok', Hadir: 'ok', Terdaftar: 'ok', Aktif: 'ok', Terlewat: 'bahaya', Terlambat: 'bahaya', Batal: 'redup', Dibatalkan: 'redup', Mundur: 'redup', 'Tidak Diikuti': 'redup', Berhenti: 'redup', Trial: 'hangat', Ditunda: 'hangat', Jeda: 'hangat', Menunggu: 'hangat' };
export const lencana = (t, w) => t && html`<span class="lencana ${w || STATUS_WARNA[t] || ''}">${t}</span>`;
export const pilihan = (n, o, v, label, extra = '') => html`<div class="pilih ${extra}"><select data-ganti="${n}" data-fk="${n}" aria-label="${label}">${opsi(o, v)}</select>${ikon('cbawah', 16)}</div>`;
export const batang = (p, label) => html`<div class="batang" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${p}" aria-label="${label}"><i style="width:${p}%"></i></div>`;
export const cincin = (n, total, uk = 44) => { const r = uk / 2 - 3, k = 2 * Math.PI * r; return mentah(`<svg class="cincin" width="${uk}" height="${uk}" viewBox="0 0 ${uk} ${uk}" aria-hidden="true"><circle cx="${uk / 2}" cy="${uk / 2}" r="${r}"/><circle class="isi" cx="${uk / 2}" cy="${uk / 2}" r="${r}" stroke-dasharray="${k}" stroke-dashoffset="${k * (1 - (total ? n / total : 0))}" transform="rotate(-90 ${uk / 2} ${uk / 2})"/></svg>`); };
