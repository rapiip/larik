# Larik · Audit 65 pilihan pemilik

**Hasil akhir** — Build produksi, TypeScript, ESLint, Ruff, 35 tes backend dan satu skenario browser menyeluruh lulus. Menutup jendela desktop menghentikan layanan. Pintasan membuka ulang Larik, dan halaman HTTP 200 cocok dengan build terbaru. Pengujian memakai data sintetis.

## Cara membaca hasil

**UI** berarti alur dicoba di Microsoft Edge dengan Playwright, baik interaktif maupun melalui skenario otomatis. **Tes** berarti perilaku diperiksa dengan data buatan di backend. **Kode** menunjukkan jalur implementasi diperiksa tanpa uji terpisah untuk setiap variasi. **Penilaian** menandai preferensi subjektif. Bukti tiap nomor memiliki cakupan berbeda.

Dua profil sementara digunakan, yaitu siklus dari profil baru dengan workbook contoh serta profil 19 periode berisi nama aset panjang, bulan terlewat, bulan hanya berisi catatan, dan pos aset yang dibuat berselang-seling dengan utang. Tidak memakai saldo atau sandi pemilik untuk pengujian.

## Pencatatan dan penyimpanan

| No. | Pilihan | Hasil | Bukti |
|---|---|---|---|
| 1 | A | Satu posisi per bulan. Kalender Jakarta mengusulkan bulan terakhir yang sudah berakhir. | UI, tes |
| 2 | B | Angka tersimpan sebelumnya disalin saat mengisi bulan baru. Angka nol ikut disalin. | UI |
| 3 | A | Bulan lampau dapat diisi belakangan. Pilih periode yang bersangkutan dan pastikan pos aktif pada periode itu. | UI, tes |
| 4 | A | Bulan aktif terakhir menghentikan pos ke depan tanpa menghapus saldo lama. | Tes |
| 5 | C | Isian valid disimpan otomatis. Tinjau bulan lalu Selesaikan bulan. Tidak ada finalisasi otomatis. | UI |
| 6 | B | Status utama Belum selesai dan Tersimpan. Catatan, koreksi, dan tahap pemeriksaan impor diberi keterangan sendiri. | UI |
| 7 | A | Edit nominal di rincian atau kolom bulan, lalu simpan sekali. | UI |
| 8 | A | Alasan koreksi nominal otomatis dicatat oleh aplikasi. | UI, tes |
| 9 | C | Ctrl+Z sebelum menyimpan dan Pulihkan versi setelah menyimpan. Pemulihan menghasilkan versi baru. | UI, tes |
| 10 | A | Pos kosong memblokir penyelesaian. Nol dan pengecualian beralasan adalah keputusan eksplisit. | UI, tes |

## Riwayat dan kemudahan input

| No. | Pilihan | Hasil | Bukti |
|---|---|---|---|
| 11 | A | Kekayaan bersih ditonjolkan, disertai perubahan nominal dan persen. | UI |
| 12 | B | Daftar awal memuat maksimal 12 bulan berisi data, terbaru dahulu. Filter tanpa pilihan tahun memeriksa seluruh arsip. | UI 19 periode |
| 13 | C | Rincian bulan memiliki halaman sendiri dengan tombol kembali dan pindah periode. | UI |
| 14 | A | Tiap pos menampilkan nilai lama, nilai baru, selisih dan persen. Pembanding nol atau tidak ada ditandai garis. | UI |
| 15 | C | Tidak ada pemilih perbandingan dua bulan bebas. Pembanding utama tetap bulan kalender sebelumnya. | Kode |
| 16 | A | Pilih nama pos untuk grafik dan tabel perjalanan pos. | UI |
| 17 | A | Pencarian nama pos, bulan, dan isi catatan. | UI, kode |
| 18 | A | Tabel bisa diedit dengan tombol eksplisit serta subtotal langsung. | UI |
| 19 | A | Matriks membuka satu bulan aktif. Layar sempit memusatkan kolom yang diedit. | UI |
| 20 | F | Enter, Shift+Enter, panah, Ctrl+S, Ctrl+Z, dan tempel beberapa nominal rupiah. Kiri dan kanan berpindah ketika kursor di tepi. Tempel lintas kolom USD atau pengecualian ditolak untuk mencegah salah satuan. | UI, kode |
| 21 | B | Tabel riwayat memakai pemisah ribuan, satuan Rp pada judul. Ringkasan dan konfirmasi tetap memperlihatkan mata uang. | UI |

## Analisis, pos dan target

| No. | Pilihan | Hasil | Bukti |
|---|---|---|---|
| 22 | G | Grafik aset, kewajiban, bersih, perubahan, komposisi, dan perjalanan tiap pos. Rentang tersedia hingga seluruh waktu. | UI |
| 23 | A | Puncak, perubahan tertinggi dan terendah, rata-rata, sejak awal tahun dan sejak awal data. Statistik sampai periode pilihan hanya memakai saldo selesai. Awal tahun memakai Desember sebelumnya. | UI, kode |
| 24 | A | Penjelasan kontribusi terbesar dihitung lokal dari perubahan saldo. Turunnya kewajiban menambah kekayaan bersih. | UI, kode |
| 25 | B | Perubahan bersih dihitung otomatis. Pemisahan laba investasi dari setoran, penarikan, dan kurs tidak bisa dipastikan hanya dari saldo bulanan. Lihat nomor 50. | Batas data |
| 26 | C | Dua kelompok tetap, Aset dan Kewajiban. | UI |
| 27 | A | Seret untuk mengurutkan. Tombol naik dan turun juga tersedia. | UI |
| 28 | B | Pos IDR dan USD, nilai gabungan dalam rupiah. | UI, tes |
| 29 | A | Satu target dapat diubah atau dikosongkan di Pengaturan. | UI |
| 30 | C | Tidak ada ramalan tanggal target. | Kode |
| 31 | B | Pengingat di Ringkasan ketika bulan kalender sebelumnya belum selesai. | UI |

## Penyimpanan, perangkat dan arah aplikasi

| No. | Pilihan | Hasil | Bukti |
|---|---|---|---|
| 32 | A | Penyelesaian dan revisi membuat arsip otomatis. Jika folder tidak tersedia, penyimpanan utama tetap berhasil dan muncul peringatan. | Tes |
| 33 | C | Folder lokal pilihan melalui jalur di Pengaturan. Arsip .vault terenkripsi. Tidak mengubah lokasi pribadi saat audit. | Tes |
| 34 | A | Ekspor Excel berisi ringkasan, rincian, versi, catatan dan kurs. Ekspor tidak dilindungi sandi. | UI, tes isi XLSX |
| 35 | A | Arsip bertanggal, pemeriksaan sandi dan pratinjau perbedaan sebelum pemulihan. Cadangan dibuat sebelum menimpa profil. | UI, tes |
| 36 | A | Hierarki angka, warna tenang dan tabel ringkas. Kenyamanan visual tetap keputusan pemilik. | Penilaian UI |
| 37 | A | Ringkasan dibuka setelah masuk dan memuat ulang. | UI |
| 38 | B | Tata letak diuji pada 360, 390, 768 dan 1280 piksel. Akses perangkat HP langsung ditunda mengikuti nomor 54. | UI simulasi |
| 39 | A | Pintasan Larik ada di desktop. Tidak membutuhkan terminal saat memakai pintasan. | Windows |
| 40 | A | Siklus input, pembacaan, revisi dan pemulihan bisa dilakukan tanpa Excel. Ekspor dan impor tetap tersedia. | UI |

## Aturan tambahan dan privasi

| No. | Pilihan | Hasil | Bukti |
|---|---|---|---|
| 41 | A | Tidak ada kewajiban mencentang setiap saldo salinan. Jika seluruh angka tetap, bisa langsung ditinjau lalu diselesaikan. | UI |
| 42 | A | Revisi hanya mengubah bulan tujuan. Selisih bulan berikutnya dihitung ulang tanpa mengubah saldonya. | Tes |
| 43 | A | Jika ada jeda, isian mengambil bulan tersimpan terakhir dengan pemberitahuan. Tidak ada persentase bulanan lintas jeda. | Kode, tes pembanding |
| 44 | B | Hapus bulan memerlukan konfirmasi, menghapus versi dan catatan bulan dari profil aktif. Cadangan lama tetap ada. | UI, tes |
| 45 | C | Bulan berjalan dapat diselesaikan setelah peringatan, bulan mendatang tidak bisa. | UI, tes |
| 46 | A | Rekening dolar dapat dibuat sebagai pos USD. | UI |
| 47 | C | Kurs otomatis dari Frankfurter dan input manual. Uji browser memakai respons simulasi termasuk gagal lalu coba lagi. Permintaan terpisah ke penyedia untuk 31 Januari 2025 berhasil. | UI, kode |
| 48 | A | Kurs dan saldo dolar tersimpan per versi. Pemulihan mengembalikan kurs versi tersebut. | Tes |
| 49 | B | Nominal USD, kurs dan ekuivalen rupiah ditampilkan pada rincian pos. | UI |
| 50 | C | Dana masuk opsional, dapat dimatikan. Selisih setelah dana masuk tetap dapat mencakup penarikan dan perubahan kurs. | UI |
| 51 | A | Pemindahan antarpos tidak memerlukan pencatatan transaksi. Perubahan antarpos dapat saling meniadakan pada total. | Kode |
| 52 | B | Saldo nol tetap ada di tabel dan tidak diberi porsi dalam grafik komposisi. Nol historis tetap dipertahankan agar grafik tren tidak salah. | UI, kode |
| 53 | B | Grafik perjalanan, daftar saldo, tertinggi, terendah, dan perubahan sejak awal. | UI |
| 54 | D | Fokus komputer. Layanan hanya terikat ke 127.0.0.1. | Kode |
| 55 | C | Lihat dan edit diuji pada ukuran layar HP. Penggunaan dari HP fisik menunggu keputusan akses perangkat. | Ditunda sesuai 54 |
| 56 | B | Pintasan memakai jendela aplikasi Edge khusus dengan profil terpisah. Tidak ada alamat browser yang perlu diketik. | Windows |
| 57 | A | Peluncur desktop menghentikan layanan saat proses jendela berakhir. Mode terminal memiliki siklus terpisah. | Windows dan tes siklus layanan |
| 58 | A | Tidak ada pembersihan otomatis versi. Hapus bulan dan pemulihan seluruh profil bisa mengganti riwayat. Batas ukuran berkas 24 MiB tetap berlaku. | Kode, tes |
| 59 | C | Salinan terbaru dan satu arsip per bulan kalender penyimpanan. Arsip bulan sebelumnya tidak tertimpa saat tahun berganti. | Tes |
| 60 | Sandi | Login satu sandi. Pemulihan opsional lewat akun Windows yang sama, diaktifkan sebelum lupa sandi. Konfirmasi Windows disimulasikan dalam tes. Arsip lama tetap membutuhkan sandi lama. | Tes profil sementara |
| 61 | B | Windows Hello tidak diperlukan. | Kode |
| 62 | B | Rincian kontribusi, perbandingan dan perjalanan pos memperkaya tampilan. Nama panjang dan kolom edit diperbaiki pada layar kecil. | Penilaian UI |
| 63 | A | Hijau untuk kenaikan, merah untuk penurunan, netral jika tetap atau perubahan kurang dari 0,1% dari nilai pembanding. | UI, kode |
| 64 | A | Mode Nyaman dan Ringkas dapat dipilih di Pengaturan. | UI |
| 65 | A | Saldo langsung terlihat sesudah masuk. Samarkan dan Kunci tersedia. | UI |

## Bukti dan cara mengulang

- [Tampilan ringkasan](images/ringkasan.png), [alur browser](../tests/ui.spec.ts), [tes penyimpanan dan versi](../tests/test_extensions.py), [profil 19 periode](../tests/usage_profile.py).
- Jalankan `.\test.ps1` untuk mengulang build, lint, tes Python dan browser. Profil interaktif tambahan tersedia melalui `.venv\Scripts\python.exe -m tests.usage_profile` di port 18766, hanya memakai data contoh dan folder sementara.
