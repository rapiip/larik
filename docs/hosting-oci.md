# Larik di Oracle Cloud dan Tailscale

Gunakan satu VM khusus, satu pemilik, satu proses FastAPI dan satu direktori data permanen. Laptop boleh mati. Server dan Windows menyimpan profil terpisah. Masuk dari perangkat lain mengganti sesi sebelumnya. Selesaikan penyimpanan dan tekan Kunci sebelum pindah perangkat.

## 1. Periksa biaya dan siapkan akses

1. Buat akun [Oracle Cloud Free Tier](https://www.oracle.com/cloud/free/). Pilih home region dengan cermat. Tetap di Free Tier, hindari upgrade ke akun berbayar. Oracle dapat meminta verifikasi kartu. Periksa [kuota, kapasitas dan ketentuan idle](https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm). Kuota terbagi dengan resource lain dalam akun. Jika kapasitas habis, coba availability domain lain di home region atau tunggu.
2. Buat akun [Tailscale Personal](https://tailscale.com/pricing) dengan email pribadi. Aktifkan MFA pada penyedia login dan Oracle. [Instal Tailscale](https://tailscale.com/download) di laptop dan HP, gunakan identitas yang sama. Catat login persis dari menu Users. Gunakan jaringan pribadi khusus, periksa daftar perangkat, jangan bagikan VM. Aktifkan MagicDNS dan HTTPS di DNS tailnet. Nama mesin masuk log sertifikat publik. Gunakan nama netral.
3. Di PowerShell dari folder proyek jalankan perintah berikut. Gunakan frasa sandi untuk kunci SSH. Pada komputer baru jalankan setup.ps1 terlebih dahulu. Jika sudah punya kunci, gunakan opsi -Key saat deploy.

```powershell
.\deploy.ps1 -CreateKey
```

4. Di Oracle buka Compute → Instances → Create instance. Gunakan Ubuntu 24.04 LTS ARM64 standar, VM.Standard.A1.Flex, 1 OCPU, RAM 4 GB, boot volume 50 GB standar. Unggah hanya file publik dari langkah 3. Pilih subnet publik dengan internet gateway dan IPv4 publik untuk SSH awal. Batasi TCP 22 ke IPv4 publik laptop dengan /32. Periksa juga aturan bawaan security list dan NSG agar tidak ada izin SSH yang lebih luas. Izinkan koneksi keluar ke internet. Jangan buka port 18763, 80 atau 443. Hindari tambahan berbayar. Lanjutkan hanya bila resource memenuhi Always Free dan biaya setelah memperhitungkan kuota akun nol. Kredit trial dapat menutupi resource berbayar.
5. Catat IPv4 VM dan cocokkan fingerprint SSH dengan informasi host tepercaya saat pertama masuk. Jika SSH gagal, cek IP sumber, status VM, rute dan kunci. Jangan menonaktifkan pemeriksaan host SSH.

## 2. Deploy dari Windows

Ganti kedua contoh berikut. Gunakan nama login Tailscale milik perangkat klien, termasuk domain bila ada. Skrip memerlukan OpenSSH, Python dari setup.ps1 dan akses sudo bawaan akun ubuntu. Docker lokal hanya diperlukan untuk -CheckOnly.

```powershell
$Server = "203.0.113.10"
$Owner = "nama@example.com"
.\deploy.ps1 -Server $Server -Owner $Owner
```

Ikuti tautan otorisasi Tailscale di terminal. Jika memakai kunci lain, tambahkan `-Key "C:\lokasi\kunci"`. Saat SSH meminta passphrase, masukkan di terminal. Jangan kirim kunci privat atau sandi ke chat ataupun GitHub.

Skrip mengirim arsip terbatas dari folder kerja termasuk perubahan yang belum di-commit. VM memasang Docker dan Tailscale, menjalankan pengujian Linux, membangun image, memasang timer, memeriksa kesehatan container dan mengaktifkan [Serve](https://tailscale.com/docs/features/tailscale-serve). Skrip menggunakan [paket resmi Tailscale untuk Ubuntu](https://pkgs.tailscale.com/stable/#ubuntu-noble). Jalankan hanya pada VM khusus baru atau VM Larik yang sama. Server menyimpan arsip rilis di direktori home ubuntu. Pantau sisa disk.

Buka alamat HTTPS yang tercetak saat Tailscale aktif. Pastikan alamat tidak dapat diakses dari luar tailnet. Uji dari laptop dan HP secara bergantian. Jika 403, cocokkan login klien dengan LARIK_OWNER di /etc/larik/.env dan pastikan perangkat klien menggunakan akun pribadi tanpa tag. Skrip menolak mengganti pemilik saat update. Jika salah, administrator harus memeriksa dan memperbaiki nilai di VM terlebih dahulu.

Setelah berhasil, coba SSH biasa ke IP Tailscale VM dari terminal kedua. Jika berfungsi, tutup aturan SSH publik di Oracle dan gunakan IP Tailscale untuk deploy berikutnya. Pastikan masih bisa login sebelum menutup terminal pertama. Perhatikan masa berlaku kunci perangkat Tailscale.

## 3. Verifikasi sebelum migrasi

1. Buat frasa sandi server minimal 12 karakter dan simpan di pengelola sandi. Tidak ada reset Windows di server. Isi satu catatan uji lalu tunggu tersimpan.
2. Buka Pengaturan → Unduh cadangan terenkripsi. Periksa berkas lewat Pulihkan cadangan → Buka berkas lain → Periksa cadangan. Kunci aplikasi.
3. Jalankan perintah berikut, lalu buka lagi dan periksa catatan yang sama. Health check internal tidak membuktikan jalur HTTPS dari HP.

```powershell
ssh -i "$HOME\.ssh\larik_oci" "ubuntu@$Server" "sudo docker compose -p larik -f /etc/larik/compose.yaml restart && sudo tailscale serve status"
```

4. Untuk membawa data lama, di Windows lokal pilih Pengaturan → Buat cadangan. Ambil file .vault bernama sesuai notifikasi dari %LOCALAPPDATA%\Larik. Simpan salinan terpisah. Jangan kirim windows.key, file Excel atau seluruh folder profil.
5. Di server buka Pulihkan cadangan → Buka berkas lain. Pilih file .vault tadi dan masukkan sandi lokal saat backup dibuat. Periksa bulan, draf, pos dan total sebelum memilih Pulihkan sekarang. Ini mengganti seluruh data uji server. Sandi server tetap berlaku. Verifikasi kembali setelah mengunci dan membuka sesi. Profil Windows asli tidak berubah. Hindari mengedit dua profil secara paralel.

## 4. Cadangan dan pembaruan

- Vault aktif ada di /var/lib/larik/data.vault. Container hanya menggunakan loopback VM. Jangan sambungkan ke proxy lain atau Funnel.
- Timer systemd menyalin vault terenkripsi pukul 02.15 WIB. Rotasi menyimpan 7 harian, 4 mingguan, 12 bulanan dan 10 pra-deploy di /var/backups/larik. Timer menyalin file, tanpa mendekripsi atau menguji sandi. Arsip internal aplikasi di /var/lib/larik terpisah dari rotasi ini.
- **VM idle bisa ditarik Oracle.** Setelah perubahan penting unduh vault atau jalankan perintah berikut untuk menyalin ke folder Larik-Backup di home Windows. Perintah memerlukan akses SSH dan sudo. Salinan ini tidak dijadwalkan dan tidak terhapus otomatis. Uji baca dengan Periksa cadangan dan simpan juga di media pribadi terpisah.

```powershell
.\.venv\Scripts\python.exe deploy/pull.py $Server
```

- Jika VM hilang, pasang VM baru dan pulihkan dari salinan luar VM sesuai bagian 3. Jika perlu mengambil arsip timer, gunakan akun administrator VM untuk menyalin satu file .vault pilihan ke folder privat ubuntu dengan izin 600 sebelum mengunduhnya melalui SCP.
- Untuk update, kunci aplikasi setelah semua perubahan tersimpan, buat cadangan luar VM, jalankan lagi deploy.ps1 dengan parameter yang sama. Jika container gagal sehat skrip mencoba mengaktifkan kembali image dan konfigurasi sebelumnya. Data tidak otomatis dikembalikan. Jika Serve gagal setelah container sehat, cek status Serve dan ulangi setelah otorisasi.
- Cek operasional melalui SSH dengan `sudo docker compose -p larik -f /etc/larik/compose.yaml ps`, `sudo systemctl status larik-backup.timer`, `sudo journalctl -u larik-backup.service`, `sudo ls -lh /var/backups/larik` dan `df -h`.
- Untuk berhenti melayani aplikasi ini pada VM khusus gunakan `sudo tailscale serve reset` lalu `sudo docker compose -p larik -f /etc/larik/compose.yaml stop`. Simpan cadangan luar VM sebelum menghapus resource.

## 5. GitHub dan pemeriksaan lokal

GitHub opsional. Buat repo pribadi kosong. Periksa daftar berkas dan isi perubahan sebelum commit. Jangan memasukkan data asli, tangkapan layar pribadi, kunci atau konfigurasi VM. Workflow menjalankan pengujian saat push ke main atau secara manual. Atur batas biaya GitHub Actions nol dengan penghentian penggunaan berbayar sebelum push. Workflow tidak menyimpan kunci SSH. Deploy dilakukan dari komputer pemilik melalui deploy.ps1.

```powershell
.\test.ps1
.\deploy.ps1 -CheckOnly
```

CheckOnly memakai Docker Desktop Linux untuk memeriksa Compose, menguji paket deploy dan menguji persistensi pada volume sintetis sementara. Uji browser memakai simulasi header Serve. Keduanya tidak membuat akun, mengakses VM atau memindahkan profil asli.
