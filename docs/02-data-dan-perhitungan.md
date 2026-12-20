# Model data dan aturan perhitungan

Satu periode menyatakan posisi pada akhir bulan kalender. Satu pos menyatakan satu komponen aset atau kewajiban. Nilai bulan lalu tidak ditambahkan ke nilai bulan ini. Catatan memiliki siklus simpan sendiri.

## 1. Hubungan utama

```mermaid
erDiagram
    POS ||--|{ LABEL_POS : memiliki
    POS ||--o{ NILAI : dicatat
    BULAN ||--o{ VERSI : mempunyai
    VERSI ||--o{ NILAI : memuat
    BULAN ||--o| CATATAN : menyimpan
    IMPOR o|--o{ VERSI : menghasilkan
    IMPOR o|--o{ CATATAN : membawa
```

## 2. Kamus data usulan

| Entitas | Field pokok | Aturan |
| --- | --- | --- |
| POS | id, kelompok, mulai, akhir, urutan | ID acak dan stabil. Kelompok aset atau kewajiban. Akhir inklusif atau kosong. |
| LABEL_POS | pos_id, mulai, alias | Satu alias per pos per awal masa berlaku. Jangan gunakan nama sebagai ID. |
| BULAN | periode, versi_final_id, revisi | Kunci unik YYYY-MM. Penunjuk final hanya ke versi pada periode yang sama. |
| VERSI | id, periode, nomor, status, alasan, asal, impor_id, dibuat, difinalkan, revisi | Satu draf terbuka per bulan. Versi final tidak diubah. Versi lama tetap dapat dibaca. |
| NILAI | versi_id, pos_id, nama_saat_itu, kelompok_saat_itu, keadaan, nominal, alasan, metode | Pasangan versi dan pos unik. Metode ketik, salin atau impor. |
| CATATAN | periode, teks, revisi, diperbarui, impor_id | Paling banyak satu catatan aktif per bulan. Revisi mencegah penimpaan. |
| IMPOR | id, sidik_berkas, versi_pemetaan, waktu, status | Lokal dan terenkripsi. Jangan simpan berkas mentah atau jalur sumber. |
| ITEM_IMPOR | impor_id, kunci_sumber, entitas, id_tujuan, revisi_setelah, tindakan | Catat perubahan untuk deteksi duplikat dan pembatalan. Simpan referensi kondisi sebelumnya bila diperlukan. |

Waktu kejadian disimpan dalam UTC. Konversi ke zona pilihan saat ditampilkan. Periode adalah kunci kalender yang tidak ikut bergeser saat konversi. Pos aktif bila periode berada di dalam intervalnya. Saat finalisasi, bekukan daftar, kelompok dan label untuk tampilan historis.

### Keadaan nilai

| Keadaan | Nominal | Ikut total | Bisa final |
| --- | --- | --- | --- |
| Belum diisi | kosong | Tidak, tandai parsial | Tidak |
| Diisi | Bilangan bulat rupiah, termasuk 0 | Ya | Ya |
| Tidak berlaku | kosong, alasan wajib | Tidak | Ya |

Nominal baru disimpan sebagai bilangan bulat nonnegatif. Kirim melalui batas aplikasi sebagai string digit agar tidak hilang presisi. Periksa batas bilangan pada setiap masukan dan hasil penjumlahan. Bila sumber memiliki pecahan atau nilai negatif, hentikan konversi baris itu dan minta keputusan lokal. Jangan membulatkan diam-diam.

## 3. Aturan hitung

Untuk bulan M, hitung dari versi yang sedang dilihat. Di riwayat gunakan versi final aktif. Di formulir beri label *sementara* untuk draf. Jadikan hasil hitung sebagai turunan sehingga riwayat dan formulir memakai fungsi yang sama.

| Metrik | Rumus atau kebijakan |
| --- | --- |
| Aset A | Jumlah semua nilai aset berstatus diisi |
| Kewajiban K | Jumlah sisa kewajiban berstatus diisi, dicatat positif |
| Kekayaan bersih B | A dikurangi K. Hasil boleh negatif. |
| Dasar pembanding P | B final pada bulan kalender M−1, termasuk lintas tahun |
| Perubahan rupiah | B dikurangi P bila P tersedia dan M lengkap |
| Perubahan persen | 100 × (B − P) / P bila P tersedia, tidak nol dan M lengkap |
| Tampilan | Rupiah penuh, pemisah ribuan titik. Persentase dua desimal dengan koma, pembulatan setengah menjauh dari nol hanya saat ditampilkan. |

Apabila P negatif, tambahkan keterangan *Pembanding negatif, lihat selisih rupiah untuk arah perubahan*. Tanda persentase bisa berlawanan dengan selisih. Bila P nol, perubahan rupiah tetap tersedia. Bila bulan sebelumnya tidak ada, tampilkan tanda pisah dan alasannya. Jangan mencari bulan yang lebih jauh secara otomatis.

**Penutupan periode.** Ambil daftar pos aktif terbaru, cocokkan dengan keputusan pada draf, cek minimal satu aset bernilai, cek konfirmasi jika daftar kewajiban kosong dan pastikan periode telah berakhir. Dalam satu transaksi simpan versi final dan perbarui penunjuk bulan. Saat koreksi M selesai, segarkan M dan perbandingan M+1 termasuk jika melewati pergantian tahun. Saldo M+1 tidak ikut diubah.

## 4. Contoh uji fiktif

Semua nominal di bawah dibuat untuk pengujian.

| Periode | Aset | Kewajiban | Bersih | Perubahan | Persen |
| --- | ---: | ---: | ---: | ---: | ---: |
| Desember 2029 | 8.000.000 | 2.000.000 | 6.000.000 | — | — |
| Januari 2030 | 8.500.000 | 2.000.000 | 6.500.000 | +500.000 | +8,33% |
| Februari 2030 | 2.000.000 | 2.000.000 | 0 | −6.500.000 | −100,00% |
| Maret 2030 | 2.000.000 | 2.500.000 | −500.000 | −500.000 | — |
| April 2030 | 2.400.000 | 2.500.000 | −100.000 | +400.000 | −80,00% |

Jika saldo bersih Desember dikoreksi menjadi Rp6.250.000, selisih Januari berubah menjadi Rp250.000 dan 4,00%. Selisih Februari tetap sama.

## 5. Kontrak tindakan

| Perintah | Prasyarat | Hasil saat sukses |
| --- | --- | --- |
| Buka bulan | Sesi terbuka, periode sah | Versi aktif, draf bila ada, catatan dan pembanding. Membaca tidak membuat saldo. |
| Simpan draf | Nomor revisi cocok, kolom yang dikirim sah | Revisi baru dan waktu tersimpan. Pengiriman ulang dengan ID operasi sama tidak membuat salinan. |
| Simpan catatan | Revisi catatan cocok | Hanya catatan berubah. |
| Finalkan | Semua aturan penutupan lulus | Satu versi final aktif. Klik ganda tidak menambah versi. |
| Mulai koreksi | Ada versi final, alasan terisi | Draf baru dengan referensi versi dasar. |
| Batalkan koreksi | Draf koreksi masih aktif | Versi final lama tetap berlaku. |
| Terapkan impor | Pratinjau disetujui, sumber dan revisi tujuan belum berubah | Semua perubahan yang disetujui diterapkan bersama atau seluruhnya dibatalkan. |

Jika ada konflik revisi, pertahankan masukan lokal di memori dan tawarkan perbandingan. Tampilkan kesalahan yang dapat ditindaklanjuti tanpa mencatat isi data di log.
