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
2. Isi saldo akhir bulan. Ketik `0` jika saldonya nol. Biarkan kolom kosong jika nilainya masih perlu diperiksa. **Isi bulan** menyimpan draf secara otomatis.
3. Lengkapi semua pos, lalu pilih **Simpan perubahan** atau tekan **Ctrl+S**. Saldo, dana masuk, dan catatan tersimpan dalam satu versi. Untuk bulan berjalan, Larik meminta konfirmasi.
4. Buka **Ringkasan** untuk membandingkan aset dan kewajiban. Untuk merevisi bulan yang sudah selesai, pilih **Edit bulan** di **Isi bulan** atau **Riwayat**, lalu **Simpan perubahan**.

Di **Riwayat**, **Pulihkan versi** membuat versi baru dan tetap menyimpan versi sebelumnya. Jika versi lama belum merekam catatan dan dana masuk, Larik mempertahankan catatan dan dana masuk yang aktif.

Punya catatan Excel? Pilih **Ringkasan → Pilih Excel** untuk membaca pratinjau. Periksa [format yang didukung](docs/03-impor-excel.md) dan pemetaan pos sebelum menyimpan hasil impor. Perubahan kekayaan bersih dapat mencakup setoran, penarikan, dan kurs sehingga berbeda dari imbal hasil investasi.

## Data dan cadangan

- Profil Windows menyimpan data terenkripsi di **%LOCALAPPDATA%\Larik\data.vault**. Simpan frasa sandi di tempat terpisah.
- Setiap kali Anda menyelesaikan atau merevisi bulan, Larik memperbarui cadangan terbaru dan arsip untuk bulan kalender saat penyimpanan. Jika muncul peringatan cadangan gagal, periksa lokasi cadangan di **Pengaturan**.
- Pilih **Pengaturan → Buat cadangan** dan salin berkas vault ke media pribadi terpisah. Uji baca melalui **Periksa cadangan** sebelum memulihkan.
- **Ekspor Excel dan CSV tidak dienkripsi.** Jauhkan data asli, kunci, cadangan, dan tangkapan layar pribadi dari direktori proyek.
- Untuk pos USD, layanan kurs menerima tanggal dan pasangan mata uang. Kurs juga dapat diisi manual. Baca [batas perlindungan](SECURITY.md) sebelum memakai data pribadi.

## Memperbarui Larik di Windows

Tunggu hingga isian tersimpan, lalu tutup Larik dan hentikan layanannya. Jika Anda memasang Larik melalui Git, jalankan perintah berikut dari folder proyek.

~~~powershell
git pull --ff-only
.\setup.ps1
.\start.ps1
~~~

Git hanya memperbarui kode. Setup dan build Windows memeriksa cadangan sebelum memasang dependensi dan mengganti hasil build. Saat layanan mulai, Larik juga memeriksa perubahan backend dan hasil build sebelum membuka database. Jika penyalinan atau verifikasi gagal, proses berhenti.

Larik menyimpan **10 cadangan pembaruan terakhir** di folder profil, termasuk draf dan riwayat yang sudah tertulis di `data.vault`. Jika salinan terakhir identik, Larik menggunakannya kembali. Untuk menguji sandi dan membaca salinan, buka **Pengaturan → Pulihkan cadangan**, pilih **Sebelum pembaruan** berdasarkan waktu, lalu tekan **Periksa cadangan**. Tidak perlu mengimpor ulang Excel setelah pembaruan.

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
