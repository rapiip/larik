# Batas perlindungan Larik

## Mode server privat

Gunakan hanya pada VM Linux khusus milik sendiri melalui [prosedur deployment](docs/hosting-oci.md). Tailscale Serve di host mengakhiri HTTPS dan mengirim identitas ke listener loopback. Hostname, origin untuk POST, protokol HTTPS yang diteruskan dan satu login pemilik diperiksa. Cookie sesi memakai Secure. Jangan aktifkan Funnel atau membuka port aplikasi.

Semua proses lokal di VM berada dalam batas kepercayaan karena dapat mengirim header ke loopback. Jangan berbagi VM. Administrator VM dan penyedia infrastruktur berpotensi mengakses memori, kode dan kunci selama sesi aktif. Enkripsi vault melindungi berkas saat disimpan. Pemulihan Windows dan pilihan jalur folder dinonaktifkan. Cadangkan vault terpisah dan simpan frasa sandi dengan aman. Uji dengan data buatan sebelum memindahkan data pribadi.

## Mode Windows lokal

Gunakan hanya pada komputer dan profil Windows tepercaya. Jangan letakkan Larik di belakang proxy atau port forwarding. Jauhkan folder proyek dan profil aktif dari layanan sinkronisasi. Untuk Google Drive, sinkronkan hanya folder cadangan terenkripsi Larik-Drive. Layanan Drive dapat melihat nama, ukuran, dan waktu perubahan berkas. Jangan bagikan folder ini. Folder sumber dan direktori data harus terpisah. Gunakan desktop.ps1 atau start.ps1 agar ACL folder data diterapkan. Hindari menjalankan backend langsung untuk profil pribadi.

- Satu layanan IPv4 loopback melayani build dan API. Middleware memeriksa Host, Origin, konteks situs, jenis konten JSON dan header khusus. Cookie sesi acak bersifat HttpOnly dan SameSite Strict. Gunakan alamat HTTP lokal yang ditentukan. Aplikasi tidak menyediakan TLS atau akses jarak jauh.
- CSP membatasi koneksi dan skrip ke origin sendiri. Gaya inline diizinkan untuk grafik. Respons aplikasi memakai no-store. React merender teks tanpa HTML mentah, log akses dimatikan dan pesan kegagalan disederhanakan.
- SQLite dan jurnal berada di memori. Format LARIK01 memiliki pengenal versi dan garam 16 byte yang diautentikasi sebagai data tambahan, nonce acak 12 byte tiap penulisan dan citra SQLite terautentikasi. Pustaka cryptography menangani [AES-256-GCM](https://cryptography.io/en/latest/hazmat/primitives/aead/) dan [Argon2id](https://www.rfc-editor.org/rfc/rfc9106.html) dengan 64 MiB, tiga iterasi, empat jalur dan kunci 32 byte. Frasa sandi tidak disimpan. Jika pengguna mengaktifkan pemulihan, Larik menyimpan salinan kunci yang dibungkus [Windows DPAPI](https://learn.microsoft.com/en-us/windows/win32/api/dpapi/nf-dpapi-cryptprotectdata) dalam windows.key. Pengguna sesi Windows yang sama dapat mengganti sandi melalui konfirmasi lokal.
- Satu proses memegang kunci berkas. Penulisan memeriksa sidik berkas aktif, membuat salinan RAM, menjalankan transaksi, memverifikasi berkas sementara terenkripsi setelah flush dan fsync, lalu mengganti berkas aktif. Paket dibatasi 24 MiB. Backup diperiksa ulang melalui integritas SQLite, foreign key dan perbandingan hasil domain. Hanya buka cadangan dari perangkat tepercaya.
- Parser XLSX memakai proses anak dan defusedxml. Tidak ada ekstraksi berkas ke direktori tujuan, evaluasi rumus atau permintaan jaringan. Batas proses delapan detik. Pembatasan ini tidak setara dengan isolasi penuh tingkat sistem operasi.
- Kunci manual menghapus tampilan tab dan menutup koneksi aktif. Tab lain menerima siaran lokal. Batas waktu diperiksa di server dan melalui polling di browser. Tab yang dibekukan browser dapat terlambat memperbarui tampilan. Mode samar hanya untuk privasi visual. Tunggu simpan selesai di semua tab sebelum mengunci.
- Aplikasi tidak melindungi dari malware, ekstensi, perekam layar, swap, hibernasi, dump memori, proses lokal bermusuhan atau pengguna sesi yang sudah terbuka. Python tidak menjamin penghapusan fisik setiap salinan rahasia dari memori. Lindungi disk dan akun Windows. Jangan mengaktifkan sinkronisasi kata sandi atau pemeriksa ejaan daring untuk entri pribadi.
- Jangan masukkan workbook, vault, log, tangkapan asli atau kunci ke repositori. Laporkan masalah dengan data buatan saja. Tidak ada audit keamanan independen.

- Kurs USD menggunakan permintaan HTTPS ke api.frankfurter.dev untuk tanggal dan pasangan USD/IDR tanpa mengirim nominal, alias atau catatan. Alamat IP terlihat oleh penyedia. Tidak ada sinkronisasi saldo.
- Jalur tujuan arsip pilihan disimpan di backup-folder.txt pada profil lokal. Salinan .vault tetap terenkripsi. File Excel dan CSV yang diekspor pengguna tidak memiliki sandi.
