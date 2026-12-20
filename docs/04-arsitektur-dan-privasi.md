# Arsitektur lokal dan privasi

**Status usulan.** Dokumen ini menetapkan sasaran untuk implementasi dan cara memeriksanya. Belum ada aplikasi, basis data, enkripsi aktif, atau pengujian keamanan atas aplikasi.

## 1. Bentuk aplikasi yang disarankan

Satu aplikasi web untuk satu pemilik di satu komputer Windows. Pemilik membuka peluncur lokal, lalu browser menampilkan halaman yang disajikan dari perangkat yang sama. Data kerja berada di direktori pribadi di luar folder proyek. Semua sumber daya tampilan disertakan secara lokal.

```mermaid
flowchart TD
 A[Browser di komputer pemilik] -->|Loopback| B[Layanan aplikasi lokal]
 B --> C[Validasi dan perhitungan]
 C --> D[Penyimpanan terenkripsi]
 E[XLSX pilihan pemilik] -->|Baca saja| F[Pembaca lokal terisolasi]
 F --> G[Pratinjau sementara]
 G -->|Disetujui| C
 D -->|Atas permintaan| H[Cadangan terenkripsi]
```

| Bagian | Pilihan awal | Alasan dan syarat |
| --- | --- | --- |
| Antarmuka | React dan TypeScript dengan Vite untuk proses build | Komponen tabel, kontrol fokus, validasi dan tampilan responsif. Sajikan hasil build dari layanan lokal yang sama. |
| Layanan | Python dan FastAPI | Satu proses untuk validasi, impor, penguncian dan transaksi. Gunakan paket rilis lokal tanpa mode debug. |
| Penyimpanan | SQLite dengan SQLCipher melalui binding yang kompatibel | Uji pemasangan dan pemulihan di Windows sejak awal. Bila enkripsi tidak tersedia, hentikan pembukaan data nyata. |
| Pembacaan XLSX | Pembaca lokal seperti openpyxl dalam mode baca saja | Baca nilai cache dan penanda tipe sel. Jangan menjalankan makro, rumus atau koneksi workbook. |

Pilihan teknologi baru dikunci setelah percobaan instalasi, lisensi, pemeliharaan dependensi, dan uji pemulihan pada komputer tujuan. Satu layanan lokal cukup untuk skala ini. Tidak perlu server publik atau akun layanan.

## 2. Batas data

| Lokasi | Boleh | Tidak boleh |
| --- | --- | --- |
| Folder proyek | Kode kelak, dokumentasi, pengujian dengan data buatan | Workbook asli, database, jurnal, cadangan, salinan catatan, rahasia, tangkapan layar pribadi |
| Direktori aplikasi milik pengguna | Penyimpanan terenkripsi, konfigurasi minimum | Kunci terbuka di samping basis data, berkas sementara berisi angka mentah |
| Browser | Antarmuka dan data yang dibutuhkan saat terbuka | Nominal di URL, judul tab, cache, localStorage, IndexedDB, riwayat pencarian atau laporan galat |
| Log | Kode kejadian, waktu, status generik | Isi permintaan, nominal, nama pos, teks catatan, nama file, jalur pribadi, token |
| Cadangan | Paket terenkripsi dengan versi skema dan pemeriksaan integritas | Ekspor otomatis ke folder bersama, penyimpanan awan atau repositori |

Gunakan jalur data privat seperti direktori aplikasi lokal per pengguna dan periksa apakah lokasi itu disinkronkan. Terapkan izin berkas bagi pengguna yang menjalankan aplikasi. Sediakan aturan pengecualian Git untuk berkas finansial dan rahasia, serta pemeriksaan sebelum commit. Jangan mengandalkan pengecualian Git sebagai satu-satunya perlindungan.

## 3. Kontrol yang harus bisa diuji

1. **Jaringan.** Dengarkan hanya pada alamat loopback yang ditentukan. Batasi Host dan Origin, gunakan satu origin, tolak permintaan perubahan tanpa bukti sesi dan perlindungan CSRF. Jangan melayani folder pengguna. Blokir koneksi eksternal dari antarmuka. Tanpa CDN, font eksternal, analitik, pelacak kesalahan, harga pasar atau pembaruan otomatis saat aplikasi dipakai.
2. **Kunci.** Pemilik membuat frasa sandi lokal. Gunakan fasilitas derivasi kunci dan enkripsi dari pustaka terpelihara. Jangan menyimpan frasa sandi atau menyerahkannya lewat argumen proses. Periksa bahwa database benar-benar terenkripsi, termasuk perlakuan terhadap jurnal, WAL dan berkas sementara. Uji bahwa pembukaan tanpa kunci atau dengan kunci salah gagal.
3. **Sesi.** Gunakan sesi acak berumur terbatas dan cookie HttpOnly dengan SameSite ketat. Sediakan tombol kunci dan penguncian otomatis, usulan setelah 10 menit tanpa aktivitas. Beri peringatan terlebih dahulu. Simpan perubahan valid, beri tahu jika ada isian belum sah, lalu hapus data tampilan dan tutup akses penyimpanan saat terkunci. Kunci juga tab lain dan cegah halaman lama muncul dari tombol kembali.
4. **Tampilan.** Sediakan mode samar dengan nilai, alias dan catatan tersembunyi. Perlakukan catatan sebagai teks biasa. Larang cache untuk respons sensitif, cegah penyematan halaman oleh situs lain dan batasi sumber skrip ke aset lokal yang disertakan. Jangan tampilkan jumlah pada notifikasi sistem.
5. **Impor.** Batasi ukuran dan durasi, periksa tipe file dan struktur arsip, isolasi parser, serta hapus staging saat selesai. Gunakan hanya file yang dipilih pemilik. Versi pertama tidak memantau folder unduhan.
6. **Pemeliharaan.** Kunci versi dependensi, tinjau perubahan sebelum memperbarui dan uji migrasi skema dengan data buatan. Jangan memakai data pemilik dalam CI, demo, tiket bug, prompt eksternal, atau layanan dukungan.

## 4. Cadangan dan pemulihan

**Buat cadangan.** Minta lokasi privat pilihan pemilik. Buat salinan konsisten melalui mekanisme basis data yang mendukung enkripsi. Paket memuat versi format, data, riwayat koreksi, catatan dan pemetaan lokal. Verifikasi salinan dengan membuka kembali dan memeriksa integritas. Tampilkan status berhasil hanya setelah verifikasi. Sarankan salinan tambahan pada media terpisah yang disimpan pemilik.

**Pulihkan.** Buka kunci cadangan ke lokasi sementara terenkripsi. Validasi versi, integritas, jumlah periode dan konsistensi total. Tampilkan perbandingan dengan data aktif. Buat cadangan kondisi saat ini sebelum penggantian. Setelah konfirmasi, tukar penyimpanan secara atomik. Jika gagal, pertahankan kondisi lama. Jangan menimpa cadangan sebelumnya.

**Batas perlindungan.** Aplikasi lokal tidak mengatasi malware di perangkat, ekstensi browser yang dapat membaca halaman, perekaman layar, atau orang yang menggunakan sesi terbuka. Workbook asli tetap berada di luar perlindungan aplikasi. Kehilangan frasa sandi dan semua kunci pemulihan yang tersedia dapat membuat data tidak bisa dibuka. Jelaskan konsekuensi ini sebelum pemilik menyimpan data nyata.

## 5. Jika kelak perlu akses dari ponsel

Tampilan sempit termasuk dalam rancangan awal. Mengakses dari perangkat berbeda mengubah batas jaringan dan autentikasi. Tinjau kebutuhan itu sebagai keputusan terpisah sebelum menambah sinkronisasi, membuka port atau menyediakan akses jarak jauh. Jangan mengaktifkannya secara bawaan.
