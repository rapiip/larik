# Larik

[![Uji Larik](https://github.com/rapiip/larik/actions/workflows/larik.yml/badge.svg)](https://github.com/rapiip/larik/actions/workflows/larik.yml)

Larik membantu satu pemilik mencatat aset dan kewajiban setiap akhir bulan. Simpan saldo dalam rupiah atau dolar AS, lihat perubahan kekayaan bersih, lalu telusuri pos yang paling memengaruhi perubahan itu.

**Laptop rusak atau baru instal ulang Windows?** [Ikuti panduan pemulihan dari Google Drive](#pemulihan-data-dari-google-drive) sebelum mengisi bulan atau mengaktifkan cadangan baru.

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

## Cadangan ganda dengan Google Drive

Fitur ini tersedia di mode Windows lokal. Larik tetap menyimpan database utama di profil Windows. Hanya berkas cadangan terenkripsi yang masuk ke folder `Larik-Drive`.

1. Masuk ke [Google Drive untuk desktop](https://support.google.com/drive/answer/10838124?hl=id) dengan akun pribadi.
2. Buka **Pengaturan → Salinan untuk Google Drive**. Tempel lokasi **Drive Saya** dari File Explorer, lalu pilih **Aktifkan salinan ganda**. Jika kolom dikosongkan, tambahkan sendiri folder `%USERPROFILE%\Larik-Drive` ke sinkronisasi Google Drive.
3. Pilih **Periksa salinan** untuk memeriksa berkas di komputer. Pastikan Google Drive untuk desktop juga melaporkan bahwa unggahan selesai.

Setiap perubahan yang tersimpan, termasuk draf, disalin ke `%LOCALAPPDATA%\Larik\riwayat-lokal` dan folder tujuan. Larik menyimpan 10 versi terbaru, arsip bulanan, serta hingga 10 cadangan sebelum pembaruan. Jika folder tujuan tidak tersedia, Larik mencoba lagi setiap 30 detik selama layanan berjalan dan saat dibuka kembali.

**Simpan frasa sandi secara terpisah dari laptop.** Jika Anda mengganti sandi, arsip yang dibuat sebelumnya tetap memerlukan sandi lama.

## Pemulihan data dari Google Drive

Panduan ini untuk Larik mode Windows lokal di komputer baru atau setelah instal ulang. GitHub menyediakan aplikasi. Data pribadi Anda dipulihkan dari **satu berkas `.vault`** yang sudah selesai diunggah ke Google Drive. Anda tidak perlu folder proyek lama atau Excel awal.

### 1. Unduh cadangan lama

1. Masuk ke [Google Drive](https://drive.google.com/) dengan akun yang dipakai di laptop lama. Untuk mengunduh cadangan, Anda cukup menggunakan browser.
2. Buka **Drive Saya → Larik-Drive → Profil-…**. Jika dahulu Anda menyinkronkan folder lokal secara manual, cari **Komputer → nama komputer lama → Larik-Drive → Profil-…**.
3. Unduh **`terbaru.vault`** ke folder pribadi di luar folder proyek. Jika ada beberapa profil, periksa waktu perubahan berkas dan pastikan isinya lewat pratinjau pada langkah 3. Pertahankan salinan asli di Drive.

Siapkan **frasa sandi Larik yang berlaku saat cadangan dibuat**. Sandi akun Google hanya digunakan untuk masuk ke Drive. Fitur pemulihan lewat akun Windows lama tidak ikut pindah ke komputer baru.

### 2. Pasang Larik dan buat profil kosong

1. Siapkan Python 3.12, Node.js 24 beserta npm, Microsoft Edge, dan koneksi internet. Pastikan perintah `python` tersedia di PowerShell.
2. Di [repositori Larik](https://github.com/rapiip/larik), pilih **Code → Download ZIP**, lalu ekstrak arsip. Jika sudah mengunduh Larik, langsung buka folder hasil ekstraksi yang berisi `setup.ps1` dan `start.ps1`.
3. Buka PowerShell di folder tersebut. Jalankan perintah pertama, tunggu hingga berhasil, lalu jalankan perintah kedua.

~~~powershell
.\setup.ps1
.\start.ps1
~~~

Biarkan terminal terbuka. Jika browser tidak terbuka otomatis, buka [Larik di komputer ini](http://127.0.0.1:18763/). Pada layar **Buat kunci lokal**, masukkan dan ulangi **frasa sandi baru**, lalu pilih **Buat dan mulai**. Simpan sandi baru di tempat aman. Biarkan profil kosong dan tunggu hingga pemulihan selesai sebelum mengaktifkan salinan ganda.

### 3. Periksa dan pulihkan cadangan

1. Buka **Pengaturan → Cadangan terenkripsi → Pulihkan cadangan**.
2. Di **Arsip di perangkat**, pilih **Buka berkas lain**. Klik **Pilih cadangan** dan buka `terbaru.vault` yang sudah diunduh.
3. Pada **Frasa sandi cadangan**, masukkan **sandi lama**, lalu klik **Periksa cadangan**. Langkah ini hanya menampilkan pratinjau.
4. Periksa jumlah periode, bulan terakhir, serta saldo di kolom **Sesudah dipulihkan**. Jika ada yang tidak sesuai, hentikan di sini dan periksa berkas lain.
5. Jika pratinjau sesuai, pilih **Pulihkan sekarang** dan konfirmasi. Larik mencadangkan kondisi saat ini lalu **mengganti seluruh data profil aktif**. Jika profil sudah berisi data yang ingin dipertahankan, simpan salinannya secara terpisah sebelum melanjutkan.

### 4. Pastikan data kembali dan aktifkan cadangan berikutnya

1. Pilih **Kunci**, lalu **Buka kunci** dengan **sandi baru** dari langkah 2. Sandi profil baru tetap berlaku setelah pemulihan.
2. Di **Ringkasan** dan **Riwayat**, cocokkan saldo, aset, kewajiban, catatan, dana masuk, draf, dan versi koreksi. Periksa juga riwayat impor serta preferensi di **Pengaturan**. Data yang bisa kembali terbatas pada isi cadangan yang berhasil diunggah.
3. Ikuti [langkah mengaktifkan cadangan ganda](#cadangan-ganda-dengan-google-drive) di komputer baru. Larik membuat folder profil baru. Pastikan Google Drive melaporkan unggahan `terbaru.vault` selesai. Pertahankan cadangan lama sampai salinan baru berhasil diperiksa.

### Jika pemulihan terkendala

| Kendala | Yang perlu dilakukan |
| --- | --- |
| Folder tidak ditemukan | Periksa akun Google, **Drive Saya**, dan **Komputer**. Cari `terbaru.vault` atau `Larik-Drive`. |
| Berkas terbaru rusak atau datanya tidak lengkap | Unduh versi lain dari profil lama, misalnya `versi-….vault`, `bulan-YYYY-MM.vault`, atau `sebelum-update-….vault`. Ulangi **Periksa cadangan** dan pilih salinan paling baru yang isinya sesuai. |
| Frasa sandi ditolak | Gunakan sandi saat berkas itu dibuat. Jika sandinya hilang, coba cadangan lain yang sandinya masih Anda ketahui. Tanpa sandi yang sesuai, berkas terenkripsi tidak dapat dibuka di komputer baru. |
| Tidak ada cadangan yang dapat dibuka | Cari salinan `.vault` di media penyimpanan lain. Mengunduh ulang aplikasi dari GitHub saja tidak dapat mengembalikan data pribadi. |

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
