const URL_GAS = () => (window.GROWUP && window.GROWUP.GAS_URL) || '';
export const terkonfigurasi = () => /^https?:\/\/.+/.test(URL_GAS()) && !/GANTI|XXXX/.test(URL_GAS());
export class GalatApi extends Error { constructor(kode, pesan, rinci) { super(pesan); this.kode = kode; this.rinci = rinci; } }

const pintu = { token: () => localStorage.getItem('gu.token') || '', habis: null };
export const saatSesiHabis = fn => { pintu.habis = fn; };
export const ukur = [];

export async function api(action, data = {}, opsi = {}) {
  if (!terkonfigurasi()) throw new GalatApi('BELUM_DIATUR', 'Alamat backend belum diisi di js/config.js.');
  const t0 = performance.now(), batal = new AbortController(), jam = setTimeout(() => batal.abort(), opsi.batas || 60000);
  let r;
  try {
    // text/plain menghindari preflight CORS yang tidak didukung Apps Script.
    const res = await fetch(URL_GAS(), { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, redirect: 'follow', signal: batal.signal,
      body: JSON.stringify({ action, token: pintu.token(), requestId: opsi.rid, data }) });
    r = await res.json();
  } catch (e) {
    throw new GalatApi('JARINGAN', navigator.onLine === false ? 'Perangkat sedang luring.' : 'Server belum bisa dihubungi.');
  } finally { clearTimeout(jam); }
  ukur.push({ aksi: action, total: Math.round(performance.now() - t0), server: r.ms }); if (ukur.length > 60) ukur.shift();
  if (!r.ok) {
    if (r.error.kode === 'SESI_HABIS' && pintu.habis) pintu.habis();
    throw new GalatApi(r.error.kode, r.error.pesan, r.error.rinci);
  }
  return r.data;
}
/** Di console: Kinerja() menampilkan waktu tiap panggilan. */
window.Kinerja = () => console.table(ukur);
