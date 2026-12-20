# Impor Excel secara lokal

**Tujuan P1** adalah melanjutkan riwayat lama tanpa mengetik ulang. Workbook dibaca saat dipilih pemilik. Aplikasi tidak mengubah workbook, tidak mengikuti tautan eksternal dan tidak menyimpan jalur file. Setelah pindah, gunakan aplikasi sebagai sumber pencatatan baru. Impor ulang dilakukan atas permintaan.

## 1. Peta format yang diperiksa

Satu lembar berisi dua blok tahunan yang tersusun vertikal. Di sebelah kanan ada tabel catatan mandiri. Koordinat berikut membantu menulis pengujian untuk format ini. Cari penanda struktur dan periksa tipe sel sebelum memakai koordinat pada file lain.

| Komponen | Blok awal | Blok berikut | Perlakuan |
| --- | --- | --- | --- |
| Judul dan petunjuk | F2, F3 | B31, B32 | Ambil tahun empat digit dari judul. Buang teks identitas. Tawarkan hari pembaruan sebagai preferensi opsional. |
| Bulan saldo | D5:J5 | D33:O33 | Kenali nama bulan Indonesia, termasuk label dengan keterangan tambahan. Blok awal hanya mencakup sebagian tahun. |
| Label pos | B, termasuk gabungan B–C | B, termasuk gabungan B–C | Gunakan sel kiri atas. Tampilkan alias sumber hanya di perangkat saat pemetaan. |
| Aset | D6:J11 | D34:O43 | Ambil angka per pos dan bulan. Baris cadangan tanpa nama dan tanpa nilai diabaikan. |
| Total aset | D12:J12 | D44:O44 | Kontrol rekonsiliasi saja. |
| Kewajiban | D14:J16 | D46:O49 | Kelompok ditentukan bagian tabel, bukan kata dalam nama pos. |
| Total kewajiban | D17:J17 | D50:O50 | Kontrol rekonsiliasi saja. |
| Kekayaan bersih | D20:J20 | D52:O52 | Bandingkan hasil hitung aplikasi. |
| Perubahan nominal dan persen | Tidak ada baris khusus | E53:O53 dan E54:O54 | Turunkan dari nilai bersih. Nilai Excel berbentuk rasio dikali 100 saat dibandingkan dalam satuan persen. |
| Bulan dan catatan | P3:Q26 | P34:Q57 | Baca jangkar sel gabungan vertikal sekali. Gunakan tahun blok dan bulan di P untuk teks pada Q. |

Jangan mengaitkan catatan dengan posisi kolom pertama. Sebagai contoh, bila kolom saldo dimulai Juni dan daftar catatan dimulai Januari, catatan Januari tetap masuk Januari. Catatan yang berdiri sendiri tidak menghasilkan saldo nol.

## 2. Alur impor

```mermaid
flowchart TD
 A[Pilih XLSX lokal] --> B[Periksa file dan temukan blok]
 B --> C{Struktur dikenali?}
 C -->|Tidak| D[Perlihatkan kendala dan hentikan]
 C -->|Ya| E[Petakan periode dan pos]
 E --> F[Periksa kelengkapan dan selisih]
 F --> G{Konflik tersisa?}
 G -->|Ya| H[Perbaiki atau kecualikan periode]
 H --> F
 G -->|Tidak| I[Pratinjau perubahan]
 I -->|Batal| J[Buang data sementara]
 I -->|Setuju| K[Cadangkan dan terapkan bersama]
 K --> L[Periksa riwayat hasil impor]
```

## 3. Aturan pembacaan dan pemetaan

1. Buka salinan dalam memori dengan batas ukuran, jumlah entri arsip, ukuran hasil ekstraksi dan waktu baca. Tolak file rusak, terenkripsi tanpa dukungan, makro dan hubungan eksternal yang perlu dijalankan. Jangan mengevaluasi rumus.
2. Deteksi blok dari kombinasi judul tahun, baris bulan, dua subtotal dan baris net worth. Jika tahun, urutan bagian atau bulan ambigu, minta pemetaan manual. Kolom dengan catatan seperti *on going* ditandai untuk tinjauan meski berisi angka lengkap.
3. Baca nilai asli sel numerik. Hapus spasi tak relevan hanya untuk pencocokan label. Jangan mengubah isi catatan bebas. Tanda strip tunggal pada catatan ditawarkan sebagai penanda kosong. Angka nol pada nilai tetap disimpan.
4. Buat daftar pasangan **alias sumber → kelompok → pos tujuan → rentang aktif**. Nama persis dalam kelompok yang sama boleh diusulkan. Ejaan berbeda, satu nama berulang, gabungan beberapa pos dan perubahan kelompok wajib ditinjau. Jangan menyatukan dua baris sumber ke satu pos pada bulan yang sama.
5. Nilai tanpa label, teks pada kolom angka, pecahan rupiah, angka negatif, formula pada baris input dan sel error menimbulkan konflik. Tampilkan alamat sel dan alasan di pratinjau lokal. Pemilik dapat memperbaiki pemetaan atau mengeluarkan periode bermasalah. Jangan mengabaikan nilai yang tidak terbaca.
6. Bila seluruh angka input kosong, abaikan hasil rumus yang tampak nol. Simpan catatan bila ada. Bila hanya sebagian kosong, buat kandidat draf. Pemilik dapat menetapkan awal atau akhir masa aktif pos, mengisi nol eksplisit atau menandai tidak berlaku dengan alasan.
7. Gunakan nilai rumus yang tersimpan di Excel hanya sebagai pembanding. Jika tidak ada, tandai *Belum bisa dicocokkan* dan minta pemeriksaan manual. Selisih hasil hitung tidak boleh ditutup lewat pos penyesuaian otomatis.

## 4. Pratinjau dan keputusan

| Kondisi per bulan | Pilihan bawaan | Syarat lanjut |
| --- | --- | --- |
| Angka lengkap dan kontrol cocok | Siap ditinjau | Pilih dan setujui sebelum masuk sebagai final. Bulan berjalan tetap draf. |
| Hanya sebagian ada atau ada label berjalan | Draf | Tinjau kekosongan atau status periode. |
| Hanya catatan | Simpan catatan | Tidak menciptakan posisi keuangan. |
| Kontrol selisih atau tidak tersedia | Tahan finalisasi | Selesaikan selisih. Jika kontrol tidak tersedia, verifikasi manual atau simpan draf. |
| Isi sama dengan data aktif | Lewati | Tidak menambah versi. |
| Isi berbeda dari bulan yang sudah final | Pertahankan versi aktif | Buka perbandingan per pos dan pilih draf koreksi bila diperlukan. |
| Catatan lama dan baru berbeda | Pertahankan catatan aktif | Tinjau kedua teks dan pilih satu atau susun gabungan secara sadar. |

Perlihatkan jumlah periode baru, draf, catatan, konflik dan baris yang dilewati. Detail tiap bulan memuat hasil hitung sumber, aplikasi dan selisih. Cocokkan rupiah tepat hingga satuan. Untuk persentase bandingkan setelah pembulatan yang sama ke dua desimal. Perubahan Januari yang sebelumnya kosong diberi label *Dihitung lintas tahun oleh aplikasi*. Ketika membandingkan nilai historis, pisahkan kecocokan jumlah dari kelengkapan isian.

## 5. Impor ulang dan pembatalan

- Sidik berkas membantu mengenali sumber identik. Bandingkan pula kunci bisnis periode, pos, keadaan dan nominal serta catatan per bulan. Mengganti nama berkas atau urutan baris tidak boleh menggandakan data.
- Simpan hasil pratinjau hanya sementara dan kaitkan dengan revisi tujuan. Jika sumber atau data lokal berubah sebelum persetujuan, buat pratinjau baru.
- Sebelum menerapkan ke data yang sudah ada, buat cadangan terenkripsi yang lolos validasi. Jika pembuatan cadangan gagal, hentikan proses. Terapkan satu kumpulan terpilih dalam satu transaksi. Kegagalan di tengah tidak boleh meninggalkan data separuh.
- **Batalkan impor** hanya membalik perubahan milik kumpulan terkait. Jika pos, periode atau catatan sudah diedit setelah impor, tahan pembatalan dan perlihatkan konflik. Jangan memulihkan seluruh basis data secara otomatis.
- Hapus bahan sementara saat selesai, batal, gagal atau sesi dikunci. Riwayat impor cukup menyimpan status, waktu dan referensi lokal untuk pembatalan.

## 6. Kapan layak beralih

Uji dengan workbook sintetis yang meniru dua blok, header bersufiks, baris cadangan, sel gabungan, label berubah dan bulan tanpa angka. Setelah uji privasi lulus, pemilik dapat mencoba pratinjau lokal atas workbook asli. Cocokkan bulan pertama, bulan terakhir, transisi tahun, semua total yang tersedia dan semua pengecualian. Simpan workbook asli terpisah sebagai arsip baca saja.
