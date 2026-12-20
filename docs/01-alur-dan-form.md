# Alur pemakaian dan spesifikasi layar

Lihat [sketsa visual](../sketsa-layar.pdf) untuk contoh fiktif. Navigasi utama terdiri dari **Isi Bulan**, **Riwayat**, **Pos**, dan **Pengaturan**. Aksi *Samarkan* dan *Kunci* selalu dapat dijangkau. Impor dan cadangan berada di Pengaturan.

## 1. Pertama kali

```mermaid
flowchart TD
 A[Buat kunci lokal] --> B{Mulai dari mana?}
 B -->|Manual| C[Pilih periode awal]
 C --> D[Tambah pos aset dan kewajiban]
 B -->|Arsip Excel| E[Pratinjau dan pasangkan pos]
 E --> F{Setujui hasil?}
 F -->|Ya| G[Simpan riwayat terpilih]
 F -->|Tidak| B
 D --> H[Isi bulan pertama]
 G --> I[Pilih bulan yang belum selesai]
 I --> H
```

Pada rilis manual, tampilkan hanya opsi yang sudah tersedia. Gunakan alias pos. Jangan minta nama lengkap, email, nomor rekening, kredensial finansial, atau kunci investasi. Tawarkan uji pemulihan cadangan setelah penyimpanan pertama.

## 2. Rutinitas bulanan

```mermaid
flowchart TD
 A[Buka kunci] --> B[Pilih periode]
 B --> C{Status bulan}
 C -->|Kosong atau catatan| D[Siapkan daftar pos aktif]
 C -->|Draf| E[Lanjutkan isian]
 C -->|Final| F[Lihat rincian terkunci]
 D --> E
 E --> G[Simpan draf dan catatan]
 G --> H{Semua pos diputuskan?}
 H -->|Belum| I[Tunjukkan pos yang terlewat]
 I --> E
 H -->|Sudah| J[Tinjau nilai dan perubahan]
 J -->|Perbaiki| E
 J -->|Finalkan| F
 F -->|Koreksi beralasan| K[Buat draf revisi]
 K --> E
```

Jika ada draf periode berbeda, tampilkan **Lanjutkan [bulan]** di samping periode usulan. Jangan berpindah periode tanpa tindakan pengguna. Memilih periode lain saat penyimpanan belum selesai akan menunggu konfirmasi simpan atau menawarkan tetap di halaman.

## 3. Isi Bulan

Judul halaman menyebut periode lengkap. Di bawahnya ada status, waktu penyimpanan terakhir dan progres. Tata letak desktop menempatkan tabel di kiri dan hasil hitung di kanan. Pada layar sempit, satu kartu per pos, ringkasan dapat dibuka, aksi utama tetap terjangkau tanpa menutupi kolom aktif.

| Elemen | Kendali | Perilaku |
| --- | --- | --- |
| Periode | Bulan dan tahun, panah sebelumnya dan berikutnya | Usulkan bulan lalu. Tanggal input hari ini tidak mengubah bulan tujuan. |
| Pos | Nama dan kelompok, tombol tambah per kelompok | Urutan stabil. Pos baru berlaku mulai periode yang dipilih. |
| Bulan lalu | Angka hanya-baca, aksi *Tetap sama* | Tersedia jika pos yang sama mempunyai nilai final bulan lalu. Satu klik mengisi satu baris dan menandainya disalin. |
| Nilai sekarang | Masukan angka dengan awalan Rp | Tampilkan ribuan setelah input. Terima digit polos atau pengelompokan Indonesia yang benar. Tolak angka ambigu, pecahan rupiah baru, tanda negatif dan notasi ilmiah. |
| Tidak berlaku | Menu per pos dengan alasan singkat | Mengeluarkan pos dari hitungan bulan ini. Jika sebelumnya ada angka, minta konfirmasi. |
| Catatan bulan | Teks bebas multiline | Opsional. Simpan mandiri, pertahankan ganti baris dan tampilkan sebagai teks biasa. |
| Hasil | Total aset, kewajiban, kekayaan bersih, perubahan | Angka sementara diberi label ketika belum lengkap. Jangan tampilkan persentase perubahan dari draf yang belum lengkap. |
| Aksi | *Simpan draf*, *Tinjau bulan*, *Finalkan* | Simpan manual tetap tersedia di samping simpan otomatis. Finalisasi hanya dari pratinjau lengkap. |

**Urutan papan ketik.** Fokus pertama pada nilai yang belum terisi. Enter menuju nilai berikutnya. Shift+Enter kembali ke nilai sebelumnya dalam tabel. Tab mengikuti urutan visual. Enter di catatan membuat baris baru. Ctrl+S menyimpan draf. Tidak ada pintasan untuk finalisasi.

**Simpan otomatis.** Simpan perubahan valid setelah jeda sekitar 600 milidetik atau ketika fokus berpindah. Gunakan satu antrean per draf. Tampilkan *Menyimpan*, *Tersimpan di perangkat ini* atau *Gagal menyimpan · Coba lagi*. Input tidak valid tetap terlihat, ditandai belum tersimpan dan tidak menimpa angka terakhir yang sah secara diam-diam.

## 4. Tinjau dan koreksi

Tinjauan menampilkan periode, hitungan pos, nilai baru dan lama, nol eksplisit, pengecualian beserta alasan, serta perubahan kekayaan bersih. Tekan nama pos untuk kembali ke kolom terkait. Jika belum lengkap, *Lengkapi isian* memindahkan fokus ke kesalahan pertama.

Koreksi dibuka dari rincian final. Minta alasan, salin versi aktif menjadi draf terpisah, lalu tampilkan selisih setiap baris. Sampai versi baru difinalkan, riwayat memakai versi lama. Jika koreksi dibatalkan, hapus hanya draf koreksi setelah konfirmasi. Mengubah catatan tidak membuka kembali angka yang sudah final.

## 5. Riwayat dan Pos

- **Riwayat** membuka daftar bulan terbaru dahulu di semua ukuran layar. Draf, catatan tanpa saldo, dan versi final lokal muncul sejak penyimpanan pertama. Pilih tahun, saring bulan dengan catatan atau penurunan, dan buka baris untuk rincian. Matriks per pos tersedia per tahun dengan Desember sebelumnya. Pratinjau Excel terpisah dan hanya baca.
- **Edit nominal** tersedia pada rincian bulan final tanpa draf koreksi. Angka sebelumnya tetap terlihat. Nilai baru mengubah pratinjau kekayaan bersih. **Simpan perubahan** mencatat satu versi untuk bulan itu dengan alasan otomatis “Edit nominal di Riwayat”. Tombol Batal membuang perubahan sementara. Pengubahan pengecualian tetap melalui koreksi lengkap. Gunakan **Catatan dan versi** untuk melihat versi sebelumnya.
- **Pos** memuat alias, kelompok, bulan mulai dan akhir, urutan dan status. Ganti nama biasa menyimpan riwayat label. Perubahan kelompok memerlukan pos baru. Perubahan masa aktif yang memengaruhi bulan final harus melalui koreksi eksplisit.
- **Pengaturan** memuat penguncian, mode samar, cadangan, pemulihan, dan riwayat impor. Jangan menaruh nama berkas sumber atau pratinjau catatan di halaman awal.

## 6. Keadaan yang mudah terlewat

| Keadaan | Respons antarmuka |
| --- | --- |
| Baru memulai, belum ada pos | “Tambahkan aset pertama untuk mulai mencatat.” |
| Ada catatan tanpa angka | “Catatan tersimpan. Saldo bulan ini belum dicatat.” |
| Satu nilai belum ada | “Masih ada 1 pos kosong. Isi 0 bila saldonya memang nol.” |
| Bulan sebelumnya kosong atau draf | “Belum ada pembanding final untuk bulan sebelumnya.” |
| Penyimpanan gagal | “Perubahan terakhir belum tersimpan. Coba lagi sebelum menutup.” |
| Dua tab mengedit bulan yang sama | “Ada versi yang lebih baru. Bandingkan perubahan sebelum melanjutkan.” |
| Mode samar | Tutup nilai, alias dan catatan, termasuk tooltip serta teks aksesibilitas. Saat dikunci, singkirkan isi dari halaman. |

Target aksesibilitas mencakup label yang tetap terlihat, fokus yang jelas, pesan kesalahan dekat kolom, status berbentuk teks dan target sentuh sekitar 44 piksel. Uji alur dengan keyboard saja dan pada lebar 360 piksel.
