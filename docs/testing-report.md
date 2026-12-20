# Verifikasi Larik · 20 Desember 2026

Build produksi, ESLint, Ruff, 37 tes pytest dan 2 skenario Playwright di Edge lulus melalui **.\test.ps1**. Skenario meliputi siklus lokal dan simulasi server privat. Semua pengujian memakai data sintetis.

## Hasil sebelumnya pada 19 Desember 2026

Pada Windows lokal, setup.ps1 dan test.ps1 selesai. Build Vite, TypeScript strict, ESLint dan Ruff lulus. **25 kasus pytest lulus**. **1 skenario Playwright di Edge lulus**. Skenario tersebut menjalankan beberapa alur berurutan pada profil sementara. Ada peringatan direktif use client dari Lucide, deprekasi httpx pada Starlette TestClient dan warna terminal Node.

## Cakupan penerimaan dengan data sintetis

| Kasus | Bukti dan batas pemeriksaan |
| --- | --- |
| U01 | Fungsi kalender Januari menghasilkan Desember sebelumnya. Periode pilihan terpisah dari waktu simpan. Jam Windows tidak diubah. |
| U02 | Alias, batas akhir inklusif dan nama final. Edge membuat delapan aset dan dua kewajiban. |
| U03–04 | Edge memeriksa nol, kosong, salin per baris, format salah dan Enter. Backend menolak negatif, pecahan, eksponen, tipe salah dan nilai panjang. |
| U05 | Reload mengembalikan nilai, kosong dan catatan. Respons 503 sintetis memicu Coba lagi. Kegagalan tulis dan penggantian berkas eksternal tidak menimpa kondisi lama. |
| U06 | Desember–April mengikuti contoh PRD, termasuk perubahan sesudah koreksi, pembanding nol, negatif, bulan terlewat dan pembulatan dua arah. Uji agregat di atas rentang integer 64 bit. |
| U07 | Catatan tanpa posisi di API, teks mirip HTML dan baris baru dipertahankan saat reload di Edge. |
| U08–09 | Bulan berjalan, isian tidak lengkap dan final berulang ditolak. Batal koreksi dan final versi baru mengubah pembanding Januari sesuai aturan. |
| U10 | Matriks dan daftar di Edge. Data mencakup kosong, catatan, draf dan final di uji domain dan browser. |
| U11 | Permintaan browser di luar loopback diblokir dan dihitung. Tidak ditemukan permintaan tersebut. Cache Storage, localStorage dan sessionStorage kosong saat diperiksa. Header no-store diuji. Vault dan cadangan tidak memuat penanda uji atau header SQLite. Internet Windows tidak dimatikan secara global. Tidak ada inspeksi paket OS, swap atau forensik cache. |
| U12 | Dua tab terkunci, sandi salah dan sesi kedaluwarsa diuji. Listener utama diperiksa di 127.0.0.1:18763. Host dan Origin berbeda ditolak. Tidak ada perangkat kedua fisik. |
| U13 | Dua tab mengubah catatan dengan revisi berbeda. Dialog perbandingan muncul dan versi tersimpan dimuat setelah persetujuan. |
| U14 | Paket valid, rusak dan sandi salah. Pemulihan melalui API mengembalikan data termasuk hasil impor, bisa dibuka kembali di profil baru dengan sandi profil baru. |
| U15–16 | Dua blok dibuat di memori dengan openpyxl. Bulan bersufiks, baris cadangan, gabungan vertikal dan horizontal, nol eksplisit dan catatan Januari di blok mulai Juni. |
| U17–18 | Tujuan ganda, nama kosong, rumus input, kontrol berbeda, pembanding nol dan formula tanpa cache memicu pemeriksaan atau menahan final. |
| U19 | Impor ulang identik ditolak sebagai perubahan kosong. Satu sel berubah memengaruhi satu periode. Nama berkas tidak dikirim ke parser. |
| U20 | Batal pratinjau, kegagalan setelah penulisan catatan, pembatalan sukses dan penolakan setelah catatan diedit. |
| U21 | Arsip cacat, terlalu besar, entri VBA dan tautan eksternal ditolak. Penanda sintetis tanpa kode aktif. |

## Laporan dan sandi

Tes tambahan memeriksa minimum enam karakter dan penolakan lima karakter, angka bulat dalam notasi ilmiah, pergantian berkas, pembukaan rincian, filter penurunan, penyimpanan CSV sintetis dan penolakan perubahan sumber. Pratinjau tidak menulis data ke profil.

## Browser dan visual

Ukuran 1440, 1280, 768, 390 dan 360 piksel. Tes memeriksa lebar dokumen dan menangkap halaman utama, kedua tema, kondisi awal, validasi, tinjauan, pratinjau impor dan kunci. Tabel tahunan memiliki gulir sendiri. Inspeksi visual dilakukan pada sampel tangkapan. Setelah inspeksi, lebar kolom beku diperbaiki, urutan final dipertahankan, pasangan impor di luar tahun dibatasi dan laporan dimuat terpisah.

Lima siklus otomatis setelah bulan pertama memasukkan sepuluh nilai dan catatan melalui keyboard, menyimpan, meninjau dan memfinalkan. Durasi 680, 658, 621, 665 dan 799 milidetik tanpa jeda mengetik manusia. Target dua menit oleh pemilik dan pemahaman istilah belum diukur.

[Layar awal](images/awal.png), [ringkasan](images/ringkasan.png), [versi ponsel](images/ponsel.png) dan [tema gelap](images/gelap.png).

Workbook pemilik diperiksa terpisah dalam mode baca saja menggunakan parser lokal dan pemeriksaan kontrol. Data pribadi tidak dimasukkan ke penyimpanan uji atau tangkapan layar. Cocokkan dengan sumber sebelum transisi dan uji baca cadangan. Hasil ini tidak mencakup audit independen, pengujian pembaca layar atau pemadaman listrik fisik.
