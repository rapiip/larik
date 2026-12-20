# PRD · Asset Tracker pribadi

**Versi 0.1 · Usulan produk untuk ditinjau sebelum pengembangan**

## 1. Pekerjaan utama

Saat memperbarui catatan bulan lalu, saya ingin melihat daftar pos yang masih relevan, mengisi nilai masing-masing sekali, lalu memeriksa kekayaan bersih dan menambahkan cerita bulan itu. Jika perlu berhenti di tengah jalan, saya bisa melanjutkan tanpa mencari sel terakhir yang diubah.

Produk ini untuk satu pemilik. Satuan pencatatan adalah **satu posisi akhir bulan per pos dalam rupiah**. Sebuah pos bisa berupa kas, rekening, nilai investasi, atau kewajiban. Untuk investasi, pemilik mengisi nilai rupiah pada akhir bulan. Tidak ada kewajiban memasukkan pembelian, penjualan, jumlah unit, atau harga satuan.

## 2. Hal yang dipertahankan dari Excel

| Pola yang teramati | Keputusan rancangan |
| --- | --- |
| Aset dan kewajiban tersusun per baris, bulan per kolom | Formulir hanya membuka satu bulan. Tampilan matriks tetap ada di Riwayat. |
| Ada blok tahunan yang dimulai di tengah tahun dan blok satu tahun penuh | Kalender mengizinkan bulan tanpa rekaman. Pergantian tahun tidak memerlukan duplikasi formulir. |
| Daftar dan sebutan pos dapat berubah antartahun | Identitas pos tetap meski namanya berubah. Cocokkan nama lama saat impor. |
| Pembaruan dilakukan pada bulan berikutnya | Judul selalu menampilkan bulan yang dicatat. Waktu menyimpan dicatat terpisah. |
| Total aset, kewajiban, nilai bersih dan perubahan dihitung | Hanya nilai pos yang diketik. Hasil hitung dapat ditelusuri ke pos penyusunnya. |
| Catatan memiliki daftar bulan sendiri | Catatan boleh disimpan tanpa saldo. Impor memasangkannya melalui tahun dan nama bulan. |

## 3. Prioritas dan batas rilis

**P0** berarti dibutuhkan agar pemilik bisa mengganti rutinitas Excel sehari-hari. **P1** adalah penghubung ke arsip lama setelah alur manual stabil. **P2** ditunda sampai ada kebutuhan nyata.

| ID | Prioritas | Kebutuhan | Syarat diterima |
| --- | --- | --- | --- |
| R01 | P0 | Buka periode yang tepat | Saat ini Januari, usulkan Desember tahun lalu. Jika sudah final, tampilkan statusnya dan pilihan periode lain. |
| R02 | P0 | Kelola daftar pos | Tambah, beri nama, urutkan, atau nonaktifkan mulai bulan tertentu. Riwayat tetap bisa dibaca dengan nama saat itu. |
| R03 | P0 | Isi satu bulan | Aset dan kewajiban dalam satu halaman. Enter berpindah ke pos berikutnya. Saldo lama terlihat sebagai pembanding. |
| R04 | P0 | Jeda dan lanjutkan | Draf lokal tersimpan setelah perubahan valid. Setelah dibuka kembali, kolom kosong tetap kosong. |
| R05 | P0 | Periksa hasil | Lihat total, nilai bersih, selisih rupiah dan persentase beserta status kelengkapan dan periode pembanding. |
| R06 | P0 | Catat konteks | Satu catatan multiline per bulan. Bisa diubah secara terpisah dari angka. |
| R07 | P0 | Selesaikan dan koreksi | Tinjau perubahan, finalkan secara eksplisit, buka koreksi dengan alasan, simpan versi baru dan hitung ulang perbandingan terkait. |
| R08 | P0 | Telusuri riwayat | Lihat satu tahun dalam matriks, pilih bulan untuk membuka detail, bedakan final, draf, hanya catatan dan kosong. |
| R09 | P0 | Jaga kerahasiaan dan pulihkan | Alur inti berfungsi tanpa internet. Bisa mengunci tampilan, membuat cadangan terenkripsi dan mengujinya sebelum memulihkan. |
| R10 | P1 | Bawa data lama | Pilih XLSX lokal, tinjau pemetaan, cek selisih, setujui perubahan, batalkan jika perlu. Impor berulang tidak menghasilkan duplikat. |
| R11 | P2 | Bantu rutinitas | Pengingat lokal sesuai jadwal pilihan, grafik tren dan ekspor Excel terpilih setelah alur dasar dipakai. |

Di luar lingkup versi awal ada transaksi harian, anggaran, koneksi bank, harga pasar otomatis, akun bersama, publikasi internet, sinkronisasi cloud dan penulisan kembali ke workbook. Bila riwayat menjadi syarat sebelum pindah, tuntaskan R10 sebelum pemakaian dengan data nyata.

## 4. Pengalaman yang dituju

1. Buka aplikasi di perangkat sendiri dan buka kunci. Halaman pertama menampilkan **Isi Bulan**, dengan periode jelas dan tombol **Lanjutkan draf** jika relevan.
2. Bandingkan setiap pos dengan bulan sebelumnya. Ketik angka baru atau pilih **Tetap sama** untuk satu baris. Tidak ada nilai yang dianggap benar tanpa tindakan.
3. Lihat jumlah yang belum diisi. Tulis catatan kapan saja. Tutup halaman setelah status **Tersimpan di perangkat ini** muncul.
4. Pilih **Tinjau bulan**. Periksa pos baru, nilai nol, pos yang tidak berlaku, dan perubahan besar. Setelah **Finalkan**, angka menjadi hanya-baca sampai ada koreksi.
5. Buka **Riwayat** untuk meninjau perkembangan dan kembali ke bulan terkait. Posisi akhir tahun menggunakan bulan terpilih, tanpa menjumlahkan saldo dari beberapa bulan.

## 5. Aturan keputusan

- **Periode** memakai kalender Asia/Jakarta sebagai usulan awal. Bulan berjalan boleh menjadi draf. Finalisasi dibuka setelah bulan berakhir. Tanggal pengingat tidak menentukan periode.
- **Batas definisi** ditetapkan pemilik. Masukkan aset sebesar bagian yang benar-benar ingin dihitung dan kewajiban sebagai sisa yang harus dibayar. Hindari memasukkan nilai yang sama di dua pos. Jika ada saldo dengan kepemilikan khusus, tampilkan untuk keputusan pemilik saat pemetaan.
- **Kelengkapan** memerlukan minimal satu nilai aset dan keputusan untuk setiap pos aktif. Nol adalah keputusan sah. Pos tanpa nilai dapat ditandai *Tidak berlaku bulan ini* dengan alasan. Kelompok kewajiban tanpa pos memerlukan konfirmasi *Tidak ada kewajiban*.
- **Perubahan** memakai bulan kalender tepat sebelumnya yang sudah final. Januari dapat dibandingkan dengan Desember. Nilai pembanding nol membuat persentase tidak tersedia. Jika pembanding negatif, gunakan pembagi bertanda seperti Excel dan jelaskan hasilnya. Perubahan nilai bersih tidak mengukur imbal hasil investasi.
- **Privasi** menjadi syarat peluncuran. Gunakan data sintetis sampai pemeriksaan penyimpanan, jaringan, pemulihan, dan kerahasiaan lulus.

## 6. Ukuran keberhasilan yang diusulkan

| Pengujian dengan data fiktif | Target sebelum dipakai |
| --- | --- |
| Isi sepuluh pos yang sudah tersedia dan satu catatan, dari formulir terbuka sampai final | Maksimal dua menit dalam dua percobaan berturut-turut dengan angka siap pakai |
| Tutup dan buka ulang setelah indikator tersimpan | Semua perubahan yang telah diakui tersimpan kembali persis |
| Ulangi impor identik dan pulihkan cadangan | Tidak ada baris ganda, tidak ada perubahan tak terduga dan hasil hitung identik |
| Uji dengan koneksi internet dimatikan dan pantau permintaan aplikasi | Seluruh P0 berfungsi, tidak ada permintaan keluar perangkat |

Ukur saat uji lokal tanpa merekam nilai atau mengirim telemetri. Ini target desain, belum merupakan hasil pengujian aplikasi.

## 7. Keputusan yang masih terbuka

| Keputusan | Usulan awal | Kapan perlu dipastikan |
| --- | --- | --- |
| Perangkat utama | Satu komputer Windows, browser lokal, tata letak responsif | Sebelum memilih cara menjalankan aplikasi. Akses dari ponsel lain perlu rancangan akses berbeda. |
| Kebijakan Januari | Gunakan Desember bila final. Tampilkan penanda lintas tahun. | Saat memeriksa hasil impor pertama karena kolom perubahan awal tahun pada sumber dapat kosong. |
| Hari pengingat | Baca petunjuk jadwal dari Excel secara lokal, minta konfirmasi sebelum mengaktifkannya | Saat menyiapkan pengingat opsional |
| Perlakuan nama pos yang berbeda | Pisahkan sampai pemilik memasangkan keduanya | Sebelum menyetujui impor |
| Penutupan bulan | Satu langkah tinjau dan satu tombol final, koreksi berversi | Saat uji alur dengan data sintetis |

Lanjutkan ke [alur dan spesifikasi formulir](docs/01-alur-dan-form.md) dan [skenario uji](docs/05-rencana-rilis.md).
