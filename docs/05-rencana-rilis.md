# Rencana pengembangan dan penerimaan

Mulai dengan simulasi satu putaran pencatatan memakai data buatan. Masing-masing tahap memiliki hasil yang dapat diuji. Tidak ada estimasi tanggal sampai lingkungan lokal dan metode penyimpanan terbukti berjalan.

## 1. Urutan implementasi

| Tahap | Hasil utama | Kriteria untuk lanjut |
| --- | --- | --- |
| 0 · Validasi rancangan | Tinjau tiga sketsa, istilah pos, perangkat utama dan cara menutup bulan | Pemilik bisa menjelaskan cara mengisi, mengoreksi dan memeriksa satu bulan. |
| 1 · Fondasi lokal | Peluncur, basis data terenkripsi, penguncian dan cadangan percobaan | Berjalan tanpa internet. Bisa dipulihkan di profil uji bersih. Kunci salah ditolak. |
| 2 · Satu bulan lengkap | Pos, pemilih periode, draf, catatan, perhitungan dan finalisasi | U01–U08 serta U13 lulus. Alur keyboard dan validasi nyaman. |
| 3 · Riwayat dan koreksi | Matriks tahunan, versi final, pemulihan dan pemeriksaan privasi | Seluruh uji P0 lulus. Ini batas rilis manual. |
| 4 · Impor opsional | Pembaca dua blok, pemetaan, perbandingan, pembatalan | U15–U21 lulus dengan file sintetis sebelum pratinjau data asli. |
| 5 · Transisi | Verifikasi hasil lokal dan bandingkan satu siklus dengan cara lama | Perbedaan ditelusuri. Cadangan teruji. Pemilik menetapkan bulan mulai beralih. |

## 2. Skenario penerimaan

Gunakan contoh hitung pada [model data](02-data-dan-perhitungan.md). Semua kasus memakai data fiktif. U01–U14 merupakan P0. U15–U21 menambah persyaratan P1.

| ID | PRD | Tindakan | Hasil yang diharapkan |
| --- | --- | --- | --- |
| U01 | R01 | Buka aplikasi pada Januari dan pilih periode usulan | Desember tahun lalu ditampilkan. Menyimpan pada Januari tidak membuat saldo Januari. |
| U02 | R02 | Ubah alias lalu nonaktifkan pos mulai Maret | Nama lama tetap tampil di bulan sebelumnya. Pos tidak diwajibkan pada Maret. |
| U03 | R03 | Masukkan 0, kosongkan baris kedua, pilih *Tetap sama* pada baris ketiga | Nol sah. Baris kosong belum lengkap. Hanya baris ketiga terisi dari pembanding. |
| U04 | R03 | Coba nilai negatif, notasi ilmiah, titik salah, angka terlalu panjang dan input keyboard | Kesalahan jelas di kolom terkait. Nilai tidak berubah menjadi nominal lain. |
| U05 | R04 | Tutup setelah status tersimpan, buka kembali. Simulasikan kegagalan simpan | Isi draf pulih persis. Saat gagal tidak ada status berhasil palsu. |
| U06 | R05 | Uji pembanding kosong, nol, negatif dan Desember–Januari | Nominal dan persen mengikuti contoh hitung. Tidak ada pembagian nol atau lompatan bulan. |
| U07 | R06 | Tulis catatan beberapa baris dengan karakter HTML pada bulan kosong | Teks tetap utuh, tidak dieksekusi, tidak membuat angka atau saldo nol. |
| U08 | R07 | Coba finalkan bulan berjalan atau belum lengkap, lalu klik ganda bulan sah | Dua kondisi pertama ditolak. Klik ganda menghasilkan satu versi. |
| U09 | R07 | Koreksi Desember, batalkan, ulangi dan setujui | Pembatalan menjaga angka lama. Setelah persetujuan, perubahan Januari dihitung ulang dan riwayat versi tetap ada. |
| U10 | R08 | Buka riwayat berisi bulan final, draf, tanpa nilai dan hanya catatan | Status dapat dibedakan tanpa mengandalkan warna. Saldo tahunan tidak dijumlah lintas bulan. |
| U11 | R09 | Matikan internet, pantau jaringan, cek log, cache dan file sementara dengan penanda fiktif unik | Semua alur berfungsi lokal. Tidak ada koneksi eksternal atau penanda terbaca di tempat yang dilarang. |
| U12 | R09 | Kunci saat dua tab terbuka, coba kembali, masukkan kunci salah dan uji akses dari perangkat lain | Data tidak tampil kembali tanpa membuka kunci. Akses perangkat lain ditolak. |
| U13 | R04 | Dua tab mengubah draf yang sama dengan revisi berbeda | Penulisan lama ditolak, tersedia perbandingan. Tidak ada penimpaan diam-diam. |
| U14 | R09 | Pulihkan cadangan valid lalu coba paket rusak dan sandi salah | Yang valid menghasilkan data dan total serupa secara tepat. Kegagalan menjaga data aktif utuh. |
| U15 | R10 | Baca dua blok tahun, bulan parsial, header bersufiks dan sel gabungan | Setiap periode muncul sekali. Catatan dikaitkan lewat bulan yang tertulis. |
| U16 | R10 | Baca kolom kosong dengan hasil formula nol, baris cadangan dan nol eksplisit | Tidak ada bulan palsu. Baris cadangan terlewati. Nol eksplisit dipertahankan. |
| U17 | R10 | Temukan perubahan alias, nama ganda dan nilai tanpa label | Muncul keputusan pemetaan. Tidak ada penggabungan otomatis. |
| U18 | R10 | Uji total berbeda, rumus tanpa cache dan persentase dengan pembanding nol | Selisih terlihat dan finalisasi bermasalah ditahan. |
| U19 | R10 | Impor identik dua kali, ubah nama file, lalu ubah satu nilai sumber | Tidak ada duplikat. Hanya perubahan relevan yang muncul untuk ditinjau. |
| U20 | R10 | Batalkan pratinjau, simulasikan gagal tulis di tengah dan batalkan impor setelah edit baru | Dua tindakan pertama tidak mengubah data. Pembatalan terakhir mendeteksi konflik. |
| U21 | R10 | Pilih arsip rusak, berukuran berlebihan, bermakro atau bertautan eksternal aktif | Tolak dengan pesan lokal yang aman. Tidak ada eksekusi atau pengambilan sumber lain. |

## 3. Uji kegunaan sebelum menerima rilis

- Masukkan sepuluh nilai dan catatan menggunakan keyboard. Catat waktu, kesalahan dan jumlah perpindahan halaman secara manual.
- Ulangi pada lebar 360 piksel. Periksa judul periode, keyboard angka, pesan kesalahan, pembesaran teks dan jangkauan tombol.
- Minta pemilik menjelaskan perbedaan *kosong*, *nol*, *tidak berlaku*, *draf* dan *final* dari tampilan saja.
- Coba situasi terlambat mengisi dua bulan. Periode yang dipilih harus jelas dan bulan yang hilang tidak boleh diisi otomatis.

## 4. Syarat berhenti sebelum menggunakan data nyata

Tahan perpindahan bila ada satu pun kondisi berikut. Data keluar perangkat, data sensitif terlihat di log, pemulihan gagal, sumber berubah tanpa izin, angka tidak bisa direkonsiliasi, atau pengisian ulang dapat menggandakan data. Perbaiki dan ulangi uji terkait dengan data sintetis. Selama itu workbook asli tetap menjadi rujukan pemilik.
