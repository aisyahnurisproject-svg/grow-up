# GROW UP

Tampilan (frontend) aplikasi pengembangan diri untuk satu pemilik: menangkap peluang belajar, mengelola pelatihan dan tugas, lalu menyimpan karya dan sertifikat.

- HTML, CSS, dan JavaScript biasa. Tidak ada proses build.
- Data tidak ada di repository ini. Data berada di Google Sheets milik pemilik dan hanya bisa dibuka setelah masuk.
- Satu-satunya berkas yang perlu diubah adalah `js/config.js`, berisi alamat Web App Apps Script.

## Memperbarui

1. Ganti berkas yang berubah.
2. Naikkan `VERSI` di baris kedua `sw.js`, misalnya dari `growup-1.0.0` ke `growup-1.0.1`. Tanpa ini, perangkat yang sudah memasang aplikasi tetap memakai versi lama.
3. Jalankan `git add .`, `git commit -m "Perbarui aplikasi"`, lalu `git push`.

Mengubah `js/config.js` saja tidak perlu menaikkan `VERSI`.

## Jangan disimpan di sini

Kode backend, kata sandi, isi spreadsheet, dan tangkapan layar berisi data asli. Repository GitHub Pages bisa dibaca siapa saja.

## Pustaka

GSAP dan ScrollTrigger (animasi Beranda), jsPDF dan AutoTable (laporan PDF). Font: Outfit, Plus Jakarta Sans, Fraunces.
