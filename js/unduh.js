// Unduhan dibuat di perangkat, jadi isinya persis sama dengan filter di layar dan tidak menunggu server.
import { namaBulan, jamDari, uang, tgl, tglWib } from './util.js';

export function simpanBerkas(blob, nama) { const a = document.createElement('a'), u = URL.createObjectURL(blob); a.href = u; a.download = nama; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 30000); }

// ---- XLSX minimal: ZIP tanpa kompresi berisi XML
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc = b => { let c = ~0; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return ~c >>> 0; };
function zip(isi) {
  const enc = new TextEncoder(), bagian = [], pusat = []; let off = 0; const u = (n, l) => { const a = new Uint8Array(l); for (let i = 0; i < l; i++) a[i] = (n >>> (8 * i)) & 255; return a; };
  const gabung = a => { const n = new Uint8Array(a.reduce((x, y) => x + y.length, 0)); let o = 0; a.forEach(x => { n.set(x, o); o += x.length; }); return n; };
  for (const [nama, teks] of isi) {
    const n = enc.encode(nama), d = enc.encode(teks), c = crc(d), k = [u(20, 2), u(0x800, 2), u(0, 2), u(0, 2), u(0x21, 2), u(c, 4), u(d.length, 4), u(d.length, 4), u(n.length, 2), u(0, 2)];
    const lokal = gabung([u(0x04034b50, 4), ...k, n, d]); bagian.push(lokal);
    pusat.push(gabung([u(0x02014b50, 4), u(20, 2), ...k, u(0, 2), u(0, 2), u(0, 2), u(0, 4), u(off, 4), n])); off += lokal.length;
  }
  const p = gabung(pusat); return new Blob([...bagian, p, gabung([u(0x06054b50, 4), u(0, 2), u(0, 2), u(pusat.length, 2), u(pusat.length, 2), u(p.length, 4), u(off, 4), u(0, 2)])], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
const x = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, '');
const kol = i => { let s = ''; i++; while (i) { s = String.fromCharCode(65 + (i - 1) % 26) + s; i = Math.floor((i - 1) / 26); } return s; };
/** lembar: [{ nama, lebar:[], baris:[[...]] }]. Baris pertama menjadi kepala. */
export function buatXlsx(lembar) {
  const sel = (v, r, c, s) => v === '' || v === null || v === undefined ? '' : typeof v === 'number' ? `<c r="${kol(c)}${r}" s="${s}"><v>${v}</v></c>` : `<c r="${kol(c)}${r}" s="${s}" t="inlineStr"><is><t xml:space="preserve">${x(v)}</t></is></c>`;
  const sheet = l => `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${l.lebar.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${l.baris.map((b, r) => `<row r="${r + 1}">${b.map((v, c) => sel(v, r + 1, c, r === 0 ? 1 : typeof v === 'number' ? 2 : 3)).join('')}</row>`).join('')}</sheetData>${l.saring ? `<autoFilter ref="A1:${kol(l.baris[0].length - 1)}${l.baris.length}"/>` : ''}</worksheet>`;
  const H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  return zip([['[Content_Types].xml', H + `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${lembar.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`],
    ['_rels/.rels', H + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
    ['xl/workbook.xml', H + `<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${lembar.map((l, i) => `<sheet name="${x(l.nama)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels', H + `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${lembar.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${lembar.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml', H + '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF6B4DB0"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="4"><xf/><xf fontId="1" fillId="2" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf><xf numFmtId="3" applyNumberFormat="1" applyAlignment="1"><alignment vertical="top"/></xf><xf applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf></cellXfs></styleSheet>'],
    ...lembar.map((l, i) => [`xl/worksheets/sheet${i + 1}.xml`, sheet(l)])]);
}

const muatSkrip = s => new Promise((ok, no) => { const e = document.createElement('script'); e.src = s; e.onload = ok; e.onerror = () => no(new Error('Pustaka PDF gagal dimuat. Coba lagi saat daring.')); document.head.append(e); });
const kepala = p => ['Pelatihan', 'Tanggal', 'Kategori', 'Penyelenggara', 'JP', 'Status', 'Sertifikat', 'Nomor sertifikat', ...(p ? ['Email terdaftar', 'Tautan akses'] : [])];
const barisT = (r, p, teksJp) => [r.judul, tgl(r.tanggal), r.kategori, r.penyelenggara, r.jp === '' ? (teksJp ? 'Belum diisi' : '') : r.jp, r.status, r.sertifikat, r.nomor, ...(p ? [r.email, r.tautan] : [])];
const barisRekap = R => [['Bulan', namaBulan(R.bulan)], ['Tugas tepat waktu', R.tw.persen === null ? 'N/A' : `${R.tw.persen}% (${R.tw.n} dari ${R.tw.total})`], ['Jam belajar aktual', jamDari(R.jam.menit) + ' jam'], ['Karya selesai', R.karya.length], ['Peluang terlewat', R.terlewat], ...(R.biaya.length ? R.biaya.map(b => ['Biaya aktual ' + b.m, uang(b.total, b.m)]) : [['Biaya aktual', 'Belum ada catatan']])];

export function unduhExcel(R, baris, jp, filter, pribadi) {
  simpanBerkas(buatXlsx([{ nama: 'Pelatihan', saring: true, lebar: [44, 14, 20, 26, 12, 14, 14, 24, ...(pribadi ? [28, 40] : [])], baris: [kepala(pribadi), ...baris.map(r => barisT(r, pribadi))] },
    { nama: 'Rekap', lebar: [30, 50], baris: [['Rekap bulanan', 'Isi'], ...barisRekap(R), ['Total JP pada tabel', jp.jp], ['Data tanpa JP', jp.kosong], ['Filter tabel', filter]] }]), `GROW UP Laporan ${R.bulan}.xlsx`);
}
export async function unduhPdf(R, baris, jp, filter, pribadi) {
  if (!window.jspdf) { await muatSkrip('./js/vendor/jspdf.umd.min.js'); await muatSkrip('./js/vendor/jspdf.plugin.autotable.min.js'); }
  const d = new window.jspdf.jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' }), ungu = [107, 77, 176], tinta = [46, 37, 69], L = d.internal.pageSize.getWidth();
  d.setTextColor(...tinta).setFont('helvetica', 'bold').setFontSize(18).text('Laporan belajar ' + namaBulan(R.bulan), 14, 18); d.setFont('helvetica', 'normal').setFontSize(9.5).setTextColor(99, 90, 122).text('Dibuat ' + tgl(tglWib(Date.now()), 'penuh') + ' dari GROW UP', 14, 24);
  d.autoTable({ startY: 30, body: barisRekap(R).slice(1), theme: 'plain', styles: { fontSize: 10, textColor: tinta, cellPadding: 1.4 }, columnStyles: { 0: { cellWidth: 52, textColor: [99, 90, 122] }, 1: { fontStyle: 'bold' } }, margin: { left: 13 } });
  let y = d.lastAutoTable.finalY + 8;
  if (R.karya.length) { d.autoTable({ startY: y, head: [['Karya selesai', 'Jenis', 'Tanggal']], body: R.karya.map(k => [k.judul, k.jenis, tgl(k.tanggal)]), headStyles: { fillColor: ungu }, styles: { fontSize: 9, textColor: tinta }, margin: { left: 14, right: 14 } }); y = d.lastAutoTable.finalY + 8; }
  d.setFontSize(9.5).setTextColor(99, 90, 122); const f = d.splitTextToSize('Filter: ' + filter, L - 28); d.text(f, 14, y);
  d.autoTable({ startY: y + f.length * 4.4, head: [kepala(pribadi)], body: baris.map(r => barisT(r, pribadi, true)), headStyles: { fillColor: ungu }, styles: { fontSize: 8.5, textColor: tinta, overflow: 'linebreak', cellPadding: 1.8 }, columnStyles: { 0: { cellWidth: pribadi ? 48 : 70 } }, margin: { left: 14, right: 14, bottom: 14 }, foot: [[`Total ${jp.jp} JP` + (jp.kosong ? `, ${jp.kosong} data belum berisi JP` : ''), ...Array(kepala(pribadi).length - 1).fill('')]], footStyles: { fillColor: [241, 234, 251], textColor: tinta }, showFoot: 'lastPage' });
  const n = d.internal.getNumberOfPages(); for (let i = 1; i <= n; i++) { d.setPage(i); d.setFontSize(8).setTextColor(99, 90, 122).text(`${i} / ${n}`, L - 14, d.internal.pageSize.getHeight() - 7, { align: 'right' }); }
  d.save(`GROW UP Laporan ${R.bulan}.pdf`);
}
