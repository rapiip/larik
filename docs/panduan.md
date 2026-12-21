# Panduan Larik · Asset Tracker pribadi

Larik mencatat posisi aset dan kewajiban akhir bulan untuk satu pemilik. Pilih mode lokal Windows atau server privat. Ringkasan memakai versi final secara bawaan jika tersedia. Profil yang baru berisi draf menampilkan angka sementara dengan label draf. Draf dan catatan bisa dilanjutkan kapan saja. Semua contoh di pengujian dan tangkapan layar memakai data sintetis.

[Lihat audit 65 pilihan, hasil uji dan perbandingan tampilan](audit-65.md)

## Server privat

Lihat [panduan Oracle Cloud dan Tailscale](hosting-oci.md) untuk pemasangan, pembaruan dan cadangan. Mode ini terpisah dari profil Windows. Skrip deploy hanya mengirim kode aplikasi dan berkas build. Data dipindahkan melalui pemulihan vault secara manual.

## Pemakaian harian di Windows

Jalankan **Larik** dari desktop Windows. Pintasan membuka jendela khusus Microsoft Edge dengan profil terpisah. Tunggu hingga perubahan tersimpan sebelum menutup jendela. Layanan desktop berhenti setelah proses jendela berakhir. Untuk membuat ulang pintasan jalankan `.\desktop.ps1` dari direktori proyek. Mode browser biasa tetap tersedia melalui `.\start.ps1`. Gunakan satu mode pada satu waktu.

- **Ringkasan** memperlihatkan pengingat bulan yang belum selesai, grafik, komposisi aset, kontribusi perubahan, dan statistik. Pasangan bulan yang terputus tidak masuk rata-rata. Perubahan di bawah 0,1% diberi warna netral. Persentase kosong jika pembanding nol.
- **Pengaturan** memuat impor, ekspor Excel, satu target kekayaan, pilihan kepadatan tabel dan input dana masuk opsional. Selisih setelah dana masuk masih bisa mencakup penarikan, kurs dan perubahan harga. Ekspor .xlsx berisi angka, catatan serta semua versi tanpa sandi. Gunakan .vault untuk pemulihan penuh.
- **USD** dipilih ketika membuat pos. Saat membuka isian tanpa kurs, Larik meminta kurs USD/IDR untuk akhir bulan atau hari ini dari [Frankfurter](https://frankfurter.dev/). Permintaan hanya menyertakan pasangan mata uang dan tanggal. Saat luring masukkan kurs manual. Gunakan 2 desimal untuk saldo dan maksimal 4 desimal untuk kurs tanpa pemisah ribuan. Pembulatan dilakukan ke rupiah terdekat per pos. Setiap versi menyimpan kursnya.
- **Pemulihan sandi** bersifat opsional. Aktifkan di Pengaturan saat masih mengetahui sandi. Setelah itu, Lupa sandi dapat dipakai pada akun Windows yang sama di komputer tersebut. Konfirmasi Windows dan buat sandi baru. Aktifkan ulang pemulihan setelah reset. Siapa pun yang dapat menggunakan sesi Windows ini berpotensi melakukan reset. Cadangan lama tetap membutuhkan sandi yang berlaku saat dibuat.
- **Cadangan otomatis** disimpan saat menyelesaikan atau mengubah bulan, memulihkan data, dan mengimpor. Satu salinan terbaru dan satu arsip per bulan kalender penyimpanan dipertahankan. Arsip bulan berjalan diperbarui setiap kali. Masukkan jalur folder lokal di Pengaturan untuk menggunakan subfolder Larik-Backup. Cadangan manual dan cadangan sebelum tindakan besar tetap di profil lokal.

## Jalankan di Windows

Gunakan PowerShell dari direktori proyek. Lingkungan yang diuji memakai Python 3.12.6, Node.js 24.5, npm dan Microsoft Edge. Internet diperlukan untuk memasang dependensi pertama kali.

```powershell
.\setup.ps1
.\start.ps1
```

Sesudah pemasangan cukup jalankan **`.\start.ps1`**. Biarkan terminal berjalan. Browser membuka [Larik lokal](http://127.0.0.1:18763/). Gunakan `-NoBrowser` bila ingin membuka alamat sendiri. Gunakan persis alamat tersebut agar pemeriksaan Host dan Origin berhasil. Tekan Kunci setelah status simpan berhasil, lalu Ctrl+C di terminal layanan atau `.\stop.ps1` dari terminal kedua. Tutup tab sebelum menghentikan layanan.

Saat pertama kali membuka aplikasi, pilih frasa sandi unik sepanjang 6–256 karakter dan simpan terpisah. Enam karakter memenuhi batas minimum. Gunakan lebih banyak karakter untuk memperkuat perlindungan. Profil baru tidak membuka arsip lama. Cadangan tetap membutuhkan sandi saat dibuat. Gunakan profil browser tepercaya dan periksa bahwa folder lokal tidak tersinkronisasi. Kunci otomatis bawaan berlaku setelah 10 menit tanpa aktivitas. **Samarkan** menyembunyikan isi tab, sementara **Kunci** menutup akses seluruh sesi.

## Satu siklus bulanan

1. Isi bulan mengusulkan bulan kalender sebelumnya di Jakarta. Pilih periode dengan panah atau kalender. Draf bulan lain bisa dibuka dari tautan lanjutkan atau Riwayat.
2. Tambahkan aset dan kewajiban dengan alias. Di Pos, atur urutan, awal dan bulan terakhir yang masih aktif. Kosongkan akhir bila masih digunakan. Ganti nama dengan bulan efektif. Buat pos baru untuk pindah kelompok. Versi final menyimpan nama dan urutan saat ditutup.
3. Masukkan rupiah utuh hingga 18 digit per pos. Contoh yang diterima adalah `1250000` dan `1.250.000`. Kosong berarti belum diputuskan. Nol berarti saldo nol. Gunakan ikon minus untuk pengecualian beralasan. Tetap sama menyalin satu nilai final bulan kalender sebelumnya.
4. Enter dan Shift+Enter berpindah antarangka. Tab menjangkau aksi lain. Ctrl+S menjalankan Simpan perubahan. Draf di Isi bulan tersimpan otomatis. Untuk mengubah catatan bulan final, pilih Edit bulan. Tunggu **Tersimpan di perangkat ini** sebelum menutup. Isian tidak valid hanya bertahan di layar. Perbaiki sebelum berpindah halaman atau terkunci.
5. Saldo baru otomatis mengikuti bulan tersimpan terakhir, termasuk jika ada jeda. Saldo USD memakai kurs periode baru. Pilih **Simpan perubahan**. Saldo, dana masuk, dan catatan menjadi satu versi. Larik memperbarui cadangan bulanan dan terbaru setelah penyimpanan final. Bulan berjalan membutuhkan konfirmasi. Semua pos harus diisi atau dikecualikan. Saldo baru yang belum diubah bisa disimpan dengan Ctrl+S.
6. Riwayat menampilkan 12 bulan data terbaru dan bisa dicari menurut bulan, pos atau catatan. Pilih periode untuk membuka rinciannya. Pilih Edit bulan atau Edit pada kolom Matriks, lalu Simpan perubahan. Ctrl+Z mengurungkan isian. Pulihkan versi membuat versi baru, termasuk catatan dan dana masuk jika tersedia. Versi lama tanpa rekaman tersebut mempertahankan catatan dan dana masuk saat ini. Koreksi lengkap dan pengecualian tersedia melalui Isi bulan. Hapus bulan menghapus semua versi dan catatan periode itu setelah konfirmasi serta pencadangan.
7. Di Ringkasan, pilih rentang 6–60 bulan. Bulan kosong memutus garis tren. Kekayaan bersih adalah aset dikurangi kewajiban. Persentase memakai pembanding bertanda dan pembulatan dua desimal. Perubahan kekayaan bersih tidak mengukur imbal hasil investasi.

## Laporan data

Buka **Ringkasan → Pilih Excel** untuk membaca workbook lokal tanpa menambah riwayat. Pilihan ini berlaku sampai sesi dikunci. Untuk menghubungkan berkas selama satu proses layanan gunakan `.\start.ps1 -Workbook "D:\folder-pribadi\contoh.xlsx"`. Jalur tidak dicatat di proyek atau database. Profil baru dengan workbook terhubung membuka Ringkasan terlebih dahulu.

Pilih Hanya tersimpan untuk angka resmi, Termasuk belum selesai untuk melihat juga saldo sementara, atau Pratinjau Excel untuk membaca sel yang terisi langsung dari workbook. Saat ada draf koreksi, laporan tetap memakai versi final. Pilih tahun atau rentang bulan terbaru. Tabel memperlihatkan aset, kewajiban, bersih, selisih dan persentase. Buka baris untuk melihat pos dan catatan. Filter daftar menampilkan penurunan atau bulan yang perlu ditinjau. Ringkasan selisih awal–akhir memakai rentang penuh. Unduh CSV mengekspor baris yang lolos filter tanpa alias atau catatan. CSV berisi angka tanpa enkripsi.

Pada pratinjau, saldo parsial dihitung dari nilai yang tersedia untuk rekonsiliasi, termasuk perbandingan terhadap bulan Excel tepat sebelumnya. Periksa baris bertanda Parsial, Berjalan atau Periksa sebelum menggunakan angka untuk keputusan. Gunakan Tinjau impor bila ingin menyimpan pilihan ke Larik. Periksa juga bulan akhir pos. Untuk profil tanpa pos, pos pada blok tahun terakhir diusulkan tetap aktif.

## Pindahkan arsip Excel

- Pertahankan workbook asli sebagai arsip baca saja di luar proyek. Pilih Impor, lalu buka XLSX satu lembar dengan format [peta sumber](03-impor-excel.md). Batas 5 MiB, 20 MiB terurai, di bawah 400 entri, area berisi data A–Q baris 1–999. Parser mengenali penanda total dan net worth di kolom B, nama bulan lengkap dari D, serta catatan di P–Q.
- Periksa setiap baris dan masa aktifnya. Pos baru secara bawaan terbatas pada tahun blok. Kosongkan akhir untuk pos yang berlanjut. Jika dua nama merujuk pada pos yang sama di tahun berbeda, pasangkan secara eksplisit dan pastikan rentangnya mencakup kedua tahun. Jangan gabungkan dua sumber dalam bulan yang sama.
- Buka Periksa pemetaan. Semua bulan mula-mula dilewati. Buka Periksa nilai untuk melihat kontrol, selisih dan nilai lama. Pilih secara kronologis agar bulan pembanding yang dipilih sebagai final ikut dihitung. Periksa catatan Januari terpisah dari awal kolom angka.
- Hanya bulan lampau lengkap dengan kontrol yang cocok dapat langsung difinalkan. Label tambahan, selisih atau formula tanpa cache mengharuskan tinjauan draf. Angka tidak terbaca atau tujuan ganda harus diperbaiki atau dilewati. Saat catatan berbeda, pilih salah satu atau gabungkan. Saat ada final berbeda, impor menawarkan draf koreksi. Selesaikan draf lokal terlebih dahulu.
- Setelah menekan Simpan dan menyetujui konfirmasi, aplikasi membuat cadangan terverifikasi dan menerapkan pilihan sekaligus. Pengaturan menampilkan riwayat impor dan tombol pembatalan. Perubahan lanjutan yang menyentuh hasil impor dapat menahan pembatalan.
- Sebelum beralih dari Excel, cocokkan bulan pertama, terakhir, lintas tahun, semua kontrol dan pengecualian. Coba satu siklus berdampingan. Pratinjau tidak mengubah isi workbook dan tidak memfinalkan saldo.

## Cadangan dan pemulihan

Data aktif berada di `%LOCALAPPDATA%\Larik\data.vault`. Jalankan **Pengaturan → Buat cadangan**. Nama acak berakhiran `.vault` muncul setelah verifikasi. Salin cadangan tersebut ke media pribadi terpisah. Cadangan lokal berada di folder yang sama sehingga kerusakan satu disk dapat menghilangkan keduanya.

### Pemulihan dari Google Drive

1. Pada komputer baru, pasang Larik dan buat profil kosong dengan frasa sandi baru. Masuk ke akun Google yang menyimpan cadangan.
2. Buka **Drive Saya → Larik-Drive → Profil-…** dan pilih `terbaru.vault` dari profil lama. Jika perlu, unduh berkas itu ke komputer pribadi. Bila memilih sinkronisasi folder lokal secara manual, cari foldernya di **Komputer**.
3. Di Larik, buka **Pengaturan → Pulihkan cadangan → Buka berkas lain**. Pilih berkas tadi dan masukkan frasa sandi saat cadangan dibuat. Klik **Periksa cadangan**. Jika pratinjau tidak sesuai, hentikan dan coba arsip bulanan atau versi lain.
4. Pada profil kosong, pilih **Pulihkan sekarang** dan konfirmasi. Kunci, lalu buka kembali dengan sandi profil baru. Periksa saldo, catatan, draf dan riwayat. Aktifkan kembali salinan ganda. Larik membuat folder profil berbeda agar salinan lama tetap ada.

### Cara kerja salinan ganda

Pada Windows, buka **Pengaturan → Salinan untuk Google Drive**. Masukkan lokasi Drive Saya yang terhubung ke akun pribadi, misalnya `G:\My Drive`. Jika kolom dikosongkan, hubungkan sendiri `%USERPROFILE%\Larik-Drive` ke sinkronisasi Google Drive untuk desktop. Pilih satu cara saja. Jangan sinkronkan seluruh folder profil aplikasi.

Setiap perubahan yang ditulis ke database, termasuk draf, disalin ke `%LOCALAPPDATA%\Larik\riwayat-lokal` dan folder tujuan. Larik mempertahankan sepuluh versi terbaru dan arsip per bulan kalender WIB. Hingga sepuluh cadangan sebelum pembaruan juga disalin dari profil lokal. Status di Larik menunjukkan hasil pemeriksaan berkas pada komputer. Pastikan Google Drive melaporkan unggahan selesai sebelum mengganti perangkat. Jika Drive tidak tersedia, Larik mencoba lagi setiap 30 detik selama layanan berjalan dan saat dibuka kembali.

Simpan frasa sandi lama dengan aman. Pemulihan lewat akun Windows lama tidak berpindah ke komputer baru. Cadangan mencakup data di database dan tidak mencakup workbook Excel sumber, kunci Windows atau sambungan Google Drive.

**Cadangan pembaruan.** Tutup Larik sebelum memperbarui aplikasi. Di Windows, setup memeriksa salinan sebelum memasang dependensi dan Vite memeriksanya sebelum mengganti hasil build. Saat layanan dimulai, Larik membandingkan sidik berkas backend, skema, dependensi yang tersedia dan hasil build. Jika berubah, Larik memeriksa cadangan sebelum membuka database. Pengambilan kode Git sendiri tidak menjalankan aplikasi. Pada profil baru tanpa data, belum ada berkas yang perlu disalin.

Larik menyalin seluruh data yang sudah ditulis ke `data.vault`, termasuk draf dan riwayat, tanpa meminta sandi. Sebelum melanjutkan, Larik membandingkan isi berkas terenkripsi byte demi byte. Pemeriksaan ini tidak menguji sandi atau isi database. Jika gagal, periksa izin folder, ruang kosong dan keberadaan berkas aktif sebelum mencoba lagi. Jangan menghapus berkas aktif.

Sepuluh salinan terakhir bernama `sebelum-update-*.vault` tersimpan di folder profil, terpisah dari pengaturan lokasi arsip bulanan. Larik memakai kembali salinan terakhir jika identik. Rotasi ini hanya berlaku untuk berkas pembaruan yang dibuat Larik. Pada **Pengaturan → Pulihkan cadangan**, pilih **Sebelum pembaruan** sesuai waktu salinan lalu gunakan **Periksa cadangan** untuk menguji sandi dan membaca isinya.

Pada Pulihkan cadangan, pilih berkas, masukkan frasa sandi saat cadangan dibuat, tekan Periksa cadangan dan bandingkan isi. Berhenti di sini untuk uji baca. Pulihkan sekarang mengganti seluruh data setelah konfirmasi dan pencadangan kondisi lama. Frasa sandi profil yang sedang terbuka tetap berlaku.

## Perawatan dan pemecahan masalah

| Gejala | Tindakan |
| --- | --- |
| Halaman tidak terbuka | Periksa terminal, alamat persis dan port 18763. Hanya satu penulis diizinkan. Ulangi setup bila build belum tersedia. |
| Gagal menyimpan | Biarkan tab terbuka. Periksa ruang dan izin disk, lalu tekan Coba lagi. Saat ada konflik bandingkan versi dan catat perubahan lokal secara aman sebelum membuang isian. |
| Struktur Excel ditolak | Periksa penanda, jumlah lembar, makro, tautan eksternal dan ukuran. Gunakan salinan kerja terpisah bila perlu menyesuaikan format. |
| Data aktif rusak | Hentikan layanan. Simpan salinan folder privat di media aman. Pindahkan berkas aktif yang rusak ke lokasi privat terpisah, pertahankan aslinya. Mulai profil baru lalu periksa cadangan sebelum memulihkan. |
| Sandi salah | Periksa tata letak papan ketik dan tunggu jeda percobaan. Sandi cadangan mungkin berbeda dari profil aktif. |

Jalankan `.\test.ps1` untuk build produksi beserta TypeScript strict, ESLint, Ruff, pytest dan Playwright pada Edge. Pengujian memakai penyimpanan sementara terpisah dan port 18764. Hasil layar sintetis di `output/playwright`. Jangan menjalankan pengujian terhadap profil pribadi.

## Struktur

| Lokasi | Tanggung jawab |
| --- | --- |
| src | React, TypeScript, gaya lokal, antrean simpan, halaman dan grafik Recharts |
| backend/server.py | FastAPI, sesi tunggal, pemeriksaan permintaan dan operasi penyimpanan |
| backend/domain.py dan schema.sql | Aturan pembukuan bulanan dan relasi SQLite |
| backend/vault.py | SQLite di RAM, enkripsi dan penggantian berkas atomik |
| backend/reader.py dan imports.py | Parser OOXML terisolasi, pemetaan, rekonsiliasi dan pembatalan |
| tests | Pembangkit workbook sintetis, tes Python dan skenario Edge |
| docs | Dokumen rencana awal, keputusan dan hasil verifikasi |

Baca [perlindungan dan batasan](../SECURITY.md), [catatan implementasi](implementation-notes.md) serta [laporan pengujian](testing-report.md). Dokumen perencanaan berikut tetap dipertahankan sebagai acuan historis.


## Alur inti

```mermaid
flowchart TD
 A[Pilih bulan] --> B[Isi aset dan kewajiban]
 B --> C[Simpan draf dan catatan]
 C --> D[Tinjau hasil hitung]
 D -->|Ada yang kurang| B
 D -->|Sudah lengkap| E[Finalkan bulan]
 E --> F[Bandingkan di riwayat]
```

Saat angka satu pos belum berubah, pemilik bisa memilih **Tetap sama**. Saat angka belum diketahui, biarkan kosong dan lanjutkan nanti. Catatan dapat disimpan kapan saja. Impor satu arah menghubungkan arsip Excel setelah alur manual diuji.

## Isi paket

| Dokumen | Gunakan untuk |
| --- | --- |
| [prd.md](../prd.md) | Meninjau kebutuhan inti, prioritas, keputusan terbuka dan ukuran keberhasilan |
| [sketsa-layar.pdf](../sketsa-layar.pdf) | Membayangkan tampilan input, riwayat dan pemeriksaan impor |
| [01-alur-dan-form.md](01-alur-dan-form.md) | Menentukan navigasi, kolom, tombol, koreksi dan keadaan gagal |
| [02-data-dan-perhitungan.md](02-data-dan-perhitungan.md) | Menyepakati penyimpanan, versi, rumus dan contoh uji |
| [03-impor-excel.md](03-impor-excel.md) | Memetakan area lembar kerja, menangani pengecualian dan mencegah data ganda |
| [04-arsitektur-dan-privasi.md](04-arsitektur-dan-privasi.md) | Menilai arsitektur lokal, penguncian, penyimpanan dan cadangan |
| [05-rencana-rilis.md](05-rencana-rilis.md) | Mengurutkan pengembangan dan menjalankan skenario penerimaan |
