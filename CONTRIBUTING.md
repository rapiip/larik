# Kontribusi untuk Larik

Mulai dengan [pemasangan lokal](README.md#mulai-di-windows). Gunakan profil sementara dan data sintetis untuk menguji perubahan. Jalankan perintah berikut dari folder proyek untuk membuka layanan uji dengan data contoh di port 18766.

~~~powershell
.venv\Scripts\python.exe -m tests.usage_profile
~~~

Buka http://127.0.0.1:18766/ dengan sandi contoh **contoh-saja**. Hentikan layanan uji dengan Ctrl+C. Jalankan **.\test.ps1** sebelum membuka pull request. Untuk perubahan tampilan, periksa tema terang dan gelap, navigasi keyboard, dan layar sempit. Untuk perubahan impor atau perhitungan, sertakan pengujian dengan angka fiktif yang menjelaskan hasil yang diharapkan.

Jika menambah berkas yang diperlukan saat build, periksa juga **.dockerignore** dan **deploy/package.py**. Workflow GitHub menguji paket deployment dan menjalankan layanan dengan volume Docker sementara.

Jelaskan masalah, perubahan perilaku, serta hasil pengujian. Jangan lampirkan data asli, vault, kunci, ekspor, atau log pribadi. Untuk masalah keamanan, ikuti [panduan keamanan](SECURITY.md).
