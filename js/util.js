// ---- HTML aman: semua nilai di-escape, kecuali hasil html`` atau mentah()
class Aman { constructor(s) { this.s = s; } toString() { return this.s; } }
export const mentah = s => new Aman(String(s));
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const urai = v => v === null || v === undefined || v === false || v === true ? '' : v instanceof Aman ? v.s : Array.isArray(v) ? v.map(urai).join('') : esc(v);
// false dan true tidak ditulis, kecuali sebagai nilai atribut aria-*.
export function html(b, ...v) { let s = b[0]; for (let i = 0; i < v.length; i++) s += (typeof v[i] === 'boolean' && /\saria-[a-z]+="$/.test(b[i]) ? String(v[i]) : urai(v[i])) + b[i + 1]; return new Aman(s); }

export const uuid = () => crypto.randomUUID ? crypto.randomUUID() : '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, c => (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16));
export const urlSah = v => /^https?:\/\/[^\s<>"']+$/i.test(v || '');
export const parse = (s, d) => { try { return s ? JSON.parse(s) : d; } catch { return d; } };

// ---- Waktu. Semua tenggat dibaca sebagai Waktu Indonesia Barat, di zona mana pun perangkat berada.
export const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
export const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
export const ZONA = { 'Asia/Jakarta': ['WIB', '+07:00'], 'Asia/Makassar': ['WITA', '+08:00'], 'Asia/Jayapura': ['WIT', '+09:00'] };
export const wib = ms => new Date(ms + 7 * 36e5).toISOString();
export const tglWib = ms => wib(ms).slice(0, 10);
export const jamWib = ms => wib(ms).slice(11, 16).replace(':', '.');
export const akhirTenggat = v => Date.parse((v.length === 10 ? v + 'T23:59:59' : v + ':00') + '+07:00');
export const msLokal = (v, zona) => Date.parse((v.length === 10 ? v + 'T00:00' : v) + ':00' + (ZONA[zona] || ZONA['Asia/Jakarta'])[1]);
export const tambahHari = (t, n) => new Date(Date.parse(t + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
export const selisihHari = (a, b) => Math.round((Date.parse(b.slice(0, 10) + 'T00:00:00Z') - Date.parse(a.slice(0, 10) + 'T00:00:00Z')) / 864e5);
export const hariDari = t => new Date(t.slice(0, 10) + 'T00:00:00Z').getUTCDay();
export const tambahBulan = (b, n) => { const [y, m] = b.split('-').map(Number), d = new Date(Date.UTC(y, m - 1 + n, 1)); return d.toISOString().slice(0, 7); };
export const namaBulan = b => BULAN[+b.slice(5, 7) - 1] + ' ' + b.slice(0, 4);
export function tgl(v, gaya) {
  if (!v) return '';
  const d = +v.slice(8, 10), b = BULAN[+v.slice(5, 7) - 1], y = v.slice(0, 4);
  if (gaya === 'penuh') return `${HARI[hariDari(v)]}, ${d} ${b} ${y}`;
  if (gaya === 'pendek') return `${d} ${b.slice(0, 3)}`;
  return `${d} ${b.slice(0, 3)} ${y}`;
}
export const tenggatTeks = v => !v ? '' : tgl(v) + (v.length > 10 ? ', ' + v.slice(11).replace(':', '.') : '');
/** "Hari ini", "Besok", "H-3", "Lewat 2 hari", atau tanggal. */
export function relatif(v, kini) {
  const n = selisihHari(tglWib(kini), v), jam = v.length > 10 ? ', ' + v.slice(11).replace(':', '.') : '';
  if (akhirTenggat(v) < kini) return n === 0 ? 'Lewat hari ini' : `Lewat ${-n} hari`;
  return n === 0 ? 'Hari ini' + jam : n === 1 ? 'Besok' + jam : n <= 7 ? `H-${n}` : tgl(v);
}
export const uang = (n, mu) => n === '' || n === undefined || n === null ? 'Belum diketahui' : (mu && mu !== 'IDR' ? mu + ' ' : 'Rp') + Number(n).toLocaleString('id-ID');
export const jamDari = m => (Math.round(m / 6) / 10).toLocaleString('id-ID');
export const sapaan = kini => { const j = +wib(kini).slice(11, 13); return j < 4 ? 'Selamat malam' : j < 11 ? 'Selamat pagi' : j < 15 ? 'Selamat siang' : j < 18 ? 'Selamat sore' : 'Selamat malam'; };

export function kanonik(url) {
  const m = /^(https?):\/\/([^/?#]+)([^?#]*)(\?[^#]*)?/i.exec(String(url || '').trim());
  if (!m) return '';
  const q = (m[4] || '').slice(1).split('&').filter(x => x && !/^(utm_|fbclid|gclid|igsh|igshid|si=|ref=|ref_src|mibextid)/i.test(x)).sort().join('&');
  return m[2].toLowerCase().replace(/^www\./, '').replace(/^m\./, '') + m[3].replace(/\/+$/, '') + (q ? '?' + q : '');
}
export const kurangiGerak = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const lapisan = fn => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), 160); }; };
