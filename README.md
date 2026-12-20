# Larik

[![Uji Larik](https://github.com/rapiip/larik/actions/workflows/larik.yml/badge.svg)](https://github.com/rapiip/larik/actions/workflows/larik.yml)

Larik membantu satu pemilik mencatat aset dan kewajiban setiap akhir bulan. Simpan saldo dalam rupiah atau dolar AS, lihat perubahan kekayaan bersih, lalu telusuri pos yang paling memengaruhi perubahan itu.

![Ringkasan Larik dengan grafik bulanan dan komposisi aset dari data simulasi](docs/images/ringkasan.png)

[Versi ponsel](docs/images/ponsel.png) · [Tema gelap](docs/images/gelap.png) · [Panduan lengkap](docs/panduan.md) · [Keamanan](SECURITY.md)

## Mulai di Windows

Siapkan Git, Python 3.12, Node.js 24 beserta npm, dan Microsoft Edge. Jalankan perintah berikut di PowerShell. Pemasangan pertama memerlukan internet.

~~~powershell
git clone https://github.com/rapiip/larik.git
Set-Location larik
.\setup.ps1
.\start.ps1
~~~

Buka [127.0.0.1:18763](http://127.0.0.1:18763/) dan buat frasa sandi unik. Untuk pemakaian berikutnya cukup jalankan **.\start.ps1**. Biarkan terminal terbuka selama aplikasi digunakan. Setelah perubahan tersimpan, pilih **Kunci**, tutup tab, lalu tekan **Ctrl+C** di terminal.

Untuk membuat pintasan desktop, jalankan **.\desktop.ps1** setelah pemasangan. Gunakan satu mode pada satu waktu. Untuk akses dari beberapa perangkat, ikuti [panduan server privat dengan Tailscale](docs/hosting-oci.md). Profil lokal dan server terpisah.

## Catatan bulan pertama

1. Buka **Isi bulan** dan pilih periode. Tambahkan pos seperti tabungan, uang tunai, atau cicilan.
2. Isi saldo akhir bulan. Angka nol menandakan saldo kosong. Biarkan kolom belum terisi jika nilainya masih perlu diperiksa.
3. Pilih **Tinjau bulan**, lalu **Selesaikan bulan**. Bulan berikutnya dapat memakai saldo sebelumnya sebagai titik awal.
4. Buka **Ringkasan** untuk membandingkan aset dan kewajiban. Di **Riwayat**, pilih bulan untuk melihat rincian, mengoreksi nominal, atau memulihkan versi sebelumnya.

Punya catatan Excel? Pilih **Ringkasan → Pilih Excel** untuk membaca pratinjau. Periksa [format yang didukung](docs/03-impor-excel.md) dan pemetaan pos sebelum menyimpan hasil impor. Perubahan kekayaan bersih dapat mencakup setoran, penarikan, dan kurs sehingga berbeda dari imbal hasil investasi.

## Data dan cadangan

- Profil Windows menyimpan data terenkripsi di **%LOCALAPPDATA%\Larik\data.vault**. Simpan frasa sandi di tempat terpisah.
- Pilih **Pengaturan → Buat cadangan** dan salin berkas vault ke media pribadi terpisah. Uji baca melalui **Periksa cadangan** sebelum memulihkan.
- **Ekspor Excel dan CSV tidak dienkripsi.** Jauhkan data asli, kunci, cadangan, dan tangkapan layar pribadi dari direktori proyek.
- Untuk pos USD, layanan kurs menerima tanggal dan pasangan mata uang. Kurs juga dapat diisi manual. Baca [batas perlindungan](SECURITY.md) sebelum memakai data pribadi.

## Pengembangan

Antarmuka menggunakan React, TypeScript, Vite dan Recharts. FastAPI melayani antarmuka dan API dari alamat yang sama. SQLite berjalan di memori selama sesi aktif.

Setelah pemasangan, jalankan seluruh pemeriksaan di PowerShell.

~~~powershell
.\test.ps1
~~~

Skrip menjalankan build, ESLint, Ruff, pytest, dan Playwright di Edge. Pengujian memakai profil sementara dan data sintetis pada port 18764 dan 18765. Semua gambar dalam dokumentasi menggunakan data sintetis.

| Kebutuhan | Rujukan |
| --- | --- |
| Pemakaian, impor, dan pemecahan masalah | [Panduan Larik](docs/panduan.md) |
| Perhitungan saldo dan riwayat versi | [Model data](docs/02-data-dan-perhitungan.md) |
| Struktur layanan dan penyimpanan | [Catatan implementasi](docs/implementation-notes.md) |
| Perubahan kode dan pengujian | [Panduan kontribusi](CONTRIBUTING.md) |
