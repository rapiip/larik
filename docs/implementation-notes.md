# Rencana implementasi Larik

1. Buktikan enkripsi, integritas dan pertukaran atomik di Windows. Gunakan satu penulis.
2. Laksanakan aturan periode, label, versi dan perbandingan di Python. Uji Desember hingga April.
3. Susun formulir, riwayat, grafik dan pengaturan dari data lokal. Uji penulisan bersamaan.
4. Isolasi pembaca Excel, uji rekonsiliasi dan pembatalan. Verifikasi pemulihan.
5. Jalankan regresi, audit visual lintas lebar, poles dan dokumentasikan peluncur.

## Arah visual

Manrope lokal dengan angka tabular. Tinta #142f32, pinus #103f40, giok #007565, mint #b6efd9, kabut #f4f7f6 dan putih #ffffff. Identitas berupa lipatan lembar buku saldo. Judul rata kiri, nilai rata kanan.

    [Larik    Isi bulan | Ringkasan | Riwayat | Pos ...    Samar Kunci]
    [< November 2026 >  Draf                       progres          ]
    [Pos       | Oktober | November | aksi] [Bersih dan perubahan   ]
    [Catatan                              ] [Simpan dan tinjau     ]

Alternatif panel samping navigasi mengurangi ruang perbandingan pada tablet. Pilih bilah atas seperti sketsa dan satu lembar berkelompok untuk nominal, hindari kartu per metrik. Di ponsel setiap baris menampilkan label periode sendiri.

## Keputusan akhir

- Satu proses FastAPI menyajikan build Vite di Windows. React dan Manrope dibundel, grafik dimuat saat halaman laporan diperlukan. Isi bulan menjadi halaman awal kecuali profil baru yang membuka laporan Excel terhubung. Ringkasan dan Impor tersedia di bilah utama. Laporan mendukung unduhan CSV atas permintaan. Pengingat dan ekspor workbook XLSX tidak disertakan.
- SQLite di memori dengan enkripsi seluruh citra dipilih untuk menghindari ketergantungan binding SQLCipher di Windows. Citra diserialisasi, dienkripsi, diuji baca, lalu diganti atomik. Backup otomatis berada di direktori privat tetap untuk menghindari pemberian akses tulis ke path arbitrer dari browser. Pengguna menyalin cadangan ke lokasi kedua secara manual.
- Skema pertama dibuat dari backend/schema.sql dengan user_version 1. Aplikasi menolak versi yang tidak dikenali. Untuk versi baru, buat migrasi berurutan pada salinan RAM setelah pencadangan, uji perubahan skema dan pemulihan sebelum menaikkan nomor. Belum ada skema aplikasi lama yang harus dimigrasikan.
- Nomor versi 0 menyatakan draf. Nomor positif terbesar per bulan adalah final aktif. Baris menyimpan alias dan urutan saat final. Kelompok pos tetap. Total, perubahan dan persen dihitung dari baris dalam domain.py. Python menggunakan int dan Decimal, antarmuka memakai BigInt untuk pratinjau rupiah. Koordinat grafik dan rasio panjang batang memakai Number.
- Token revisi acak berlaku untuk satu profil dan berubah tiap penulisan. Pendekatan ini juga dapat menolak perubahan tab lain pada bulan berbeda. Konflik draf dapat dibandingkan. Saat mengelola pos atau impor, muat ulang dan ulangi pemetaan jika profil berubah. Antrean draf hanya mengizinkan satu simpan aktif. Operasi terakhir dengan ID dan isi sama dapat diulang tanpa revisi ganda.
- Parser produksi membaca subset OOXML memakai zipfile dan defusedxml dalam proses terpisah agar dapat mempertahankan digit sumber, jenis sel dan cache formula tanpa perhitungan. openpyxl hanya membangun fixture. Peta mengikuti satu lembar dengan blok bertumpuk. Struktur tidak dikenal ditolak. Keputusan akhir untuk kontrol yang hilang atau berbeda dilakukan pada formulir draf setelah tinjauan manual.
- Pemetaan dan keputusan disimpan sebagai metadata batch terenkripsi. Pembatalan membalik entitas terkait di transaksi terpisah setelah memeriksa perubahan versi, catatan dan penggunaan ulang pos. Salinan seluruh profil tidak dipulihkan otomatis saat membatalkan impor.
- Ukuran snapshot terenkripsi dibatasi 24 MiB. Biaya salin dan enkripsi meningkat seiring jumlah riwayat. Desain ini ditujukan untuk skala satu pemilik.
