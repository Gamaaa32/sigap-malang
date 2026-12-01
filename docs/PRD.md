# PRD SIGAP Malang

Versi 1.0, 22 November 2026

## 1. Ringkasan

SIGAP Malang adalah website yang membantu admin (operator) mengoordinasikan ambulans dan polisi untuk kecelakaan lalu lintas di Kota Malang. Laporan dari warga dan dari 112 diverifikasi admin menjadi insiden. Sistem lalu menyarankan unit terdekat yang tersedia, petugas memperbarui status dari HP, dan data insiden membentuk peta titik rawan publik.

SIGAP tidak menggantikan panggilan 112. Setiap layar warga menampilkan ajakan menelepon 112 untuk kondisi darurat.

## 2. Masalah

- Unit penanganan berasal dari banyak instansi (PSC 119, kepolisian, ambulans relawan), sehingga koordinasi rumit.
- Laporan kecelakaan dari banyak sumber perlu diverifikasi dan digabung agar unit tidak dikirim ganda.
- Waktu respons dan titik rawan belum tercatat sebagai data yang bisa dianalisis.

Angka pendukung pada usulan (433 kejadian kecelakaan di Kota Malang pada 2023, kecelakaan sebagai laporan terbanyak di Ngalam 112, sekitar 70 ambulans relawan) **wajib dilengkapi sumber resmi** sebelum masuk laporan.

## 3. Tujuan dan ukuran keberhasilan

| Tujuan | Ukuran (dari data sistem) |
| --- | --- |
| Penugasan cepat | Median waktu laporan masuk → unit ditugaskan (`v_waktu_respons.menit_dispatch`) |
| Unit cepat sampai | Median waktu ditugaskan → unit tiba (`menit_tempuh`) |
| Tidak ada penugasan ganda | Ditegakkan database: satu unit satu tugas aktif |
| Titik rawan terpetakan | Jumlah insiden per kelurahan (`v_titik_rawan`) |

## 4. Aktor dan hak akses

| Aktor | Cara mendapat akun | Email | Halaman utama |
| --- | --- | --- | --- |
| Publik (tanpa login) | tidak ada | tidak ada | `/` peta titik rawan |
| Warga (`user`) | Daftar sendiri (email/password atau Google) | domain bebas, selain `*.sigap.id` | `/lapor` |
| Admin | Dibuat lewat seeder / admin lain | `@admin.sigap.id` | `/admin` |
| Polisi | Dibuat admin | `@polisi.sigap.id` | `/petugas` |
| Ambulans | Dibuat admin | `@ambulans.sigap.id` | `/petugas` |

Satu halaman login untuk semua aktor. Setelah login, server membaca role dari tabel `users` lalu mengarahkan ke halaman yang sesuai.

## 5. Ruang lingkup

**Termasuk:** kecelakaan lalu lintas di Kota Malang (5 kecamatan); website responsif untuk desktop dan HP; PWA agar bisa dipasang ke layar utama; Web Push untuk petugas.

**Tidak termasuk:** kedaruratan medis non-kecelakaan; aplikasi native Android/iOS; integrasi langsung dengan sistem 112 atau PSC 119; rute jalan dan estimasi waktu tempuh (hanya jarak garis lurus); pembayaran.

## 6. Fitur dan kriteria penerimaan

### F1. Autentikasi dan role
- Login email/password lewat Firebase; warga juga bisa memakai Google.
- Server memverifikasi token Firebase, membuat session cookie, lalu mencari `firebase_uid` di `users`. Akun tanpa baris `users`, atau dengan `aktif = false`, ditolak.
- Halaman daftar menolak email berdomain `*.sigap.id` dengan pesan "Domain ini khusus petugas".
- Mengakses halaman role lain (mis. warga membuka `/admin`) menghasilkan 403 atau redirect, dicek di server.
- Petugas baru wajib mengganti kata sandi sementara saat login pertama.

### F2. Peta titik rawan (publik)
- Menampilkan jumlah insiden per kelurahan dari `v_titik_rawan`, filter 30 hari / 12 bulan.
- Peringkat kelurahan dan detail kelurahan terpilih (jumlah, keparahan berat, jenis terbanyak).
- Tidak menampilkan data pelapor apa pun.
- Banner "Telepon 112" selalu terlihat.

### F3. Kirim laporan (warga)
- Lokasi diambil dari Geolocation API setelah izin browser; bisa digeser manual.
- Isian: jenis kejadian (pilihan), perkiraan jumlah korban, keterangan, foto opsional.
- Setelah terkirim, warga melihat status: diterima → diverifikasi → unit dikirim → selesai.
- Halaman Laporanku menampilkan status, termasuk "Digabung" (duplikat) dan "Ditolak".

### F4. Verifikasi dan dispatch (admin)
- Antrean laporan berstatus `baru`, terbaru di atas, dengan penanda sumber (WEB / 112).
- Petunjuk kemungkinan duplikat bila ada insiden aktif dalam radius dekat.
- Tiga aksi: jadikan insiden baru, gabungkan ke insiden yang ada (status `duplikat`), atau tolak.
- Admin bisa menginput laporan dari 112 (sumber `112`, tanpa pelapor).
- Setelah insiden dibuat: daftar ambulans dan polisi terdekat berstatus `tersedia` dari `cari_unit_terdekat()`, beserta jaraknya; rumah sakit ber-IGD terdekat dari `cari_rs_terdekat()`.
- Menugaskan unit membuat baris `penugasan`. Jika unit sudah punya tugas aktif, database menolak dan admin melihat pesan yang jelas.
- Tabel penugasan aktif dari `v_penugasan_aktif`.

### F5. Petugas (polisi dan ambulans)
- Beranda: kartu tugas aktif, tombol siap menerima tugas (dikunci saat ada tugas aktif), izin notifikasi + notifikasi uji, pasang ke layar utama, status lokasi terakhir, ringkasan bulan ini.
- Tugas aktif: detail insiden, unit pasangan, tombol navigasi (buka Google Maps), satu tombol besar untuk memajukan status `ditugaskan → berangkat → di_lokasi → selesai`.
- Ambulans memilih rumah sakit tujuan sebelum menandai selesai.
- Status tidak bisa melompat (ditegakkan trigger).
- Riwayat tugas dan halaman akun (data dari admin, ganti kata sandi, keluar).

### F6. Notifikasi darurat (Web Push)
- Petugas mengizinkan notifikasi; langganan disimpan di `langganan_notifikasi` per perangkat.
- Saat penugasan dibuat, server mengirim Web Push ke semua perangkat aktif milik petugas unit tersebut.
- Isi: judul "Tugas darurat <kode insiden>, <keparahan>", ringkasan, aksi "Buka tugas" dan "Lihat rute". Pakai `requireInteraction` agar notifikasi tidak hilang sendiri di perangkat yang mendukung.
- Langganan yang gagal permanen (HTTP 404/410) ditandai `aktif = false`.

### F7. Data master (admin)
- Akun petugas: buat akun (domain email terkunci sesuai role, unit tersaring sesuai jenis), nonaktifkan atau aktifkan. Akun tidak dihapus.
- Unit: daftar, tambah, ubah menjadi nonaktif.

### F8. Laporan waktu respons (admin)
- Median waktu respons per kecamatan dan jenis unit (`v_ringkasan_waktu_respons`), insiden per minggu, rekap per instansi, titik rawan teratas, unduh CSV.

## 7. Kebutuhan non-fungsional

- Responsif dari lebar 360 px sampai desktop; layar petugas dan warga dirancang untuk HP.
- Aksesibilitas WCAG 2.1 AA: kontras, label form, fokus terlihat, target sentuh minimal 44 px.
- Keamanan: role dicek di server, query berparameter, rahasia di environment variable, session cookie `httpOnly` + `secure` + `sameSite=lax`.
- Integritas: transaksi untuk perubahan multi-tabel; row lock pada unit saat penugasan.
- Region Vercel dan Neon sama-sama Singapura.

## 8. Batasan yang diketahui

- Web Push mengikuti tampilan sistem HP; tidak bisa berbunyi terus seperti alarm. Di iPhone hanya bekerja setelah website dipasang ke Layar Utama.
- Lokasi unit hanya terkirim selama halaman petugas terbuka.
- Jarak memakai garis lurus (haversine), bukan rute jalan.
- Data contoh (kelurahan, koordinat RS, unit) perlu dicocokkan dengan data resmi.

## 9. Pertanyaan terbuka

| No | Pertanyaan | Usulan default |
| --- | --- | --- |
| 1 | Formulir warga menanyakan jenis kejadian dan perkiraan korban, tetapi `laporan_masuk` belum punya kolomnya | **Diputuskan:** kolom `jenis_kejadian_id` (boleh kosong) dan `perkiraan_korban` ditambahkan (Tahap 2) |
| 2 | Apakah aslab mengizinkan PostGIS? | Tidak; tetap haversine |
| 3 | Siapa narasumber wawancara (NCC 112 / PSC 119)? | Diputuskan tim |
| 4 | Penyimpanan foto laporan | Firebase Storage, URL disimpan di `foto_url`. **Ditunda:** bucket Storage baru butuh paket Blaze; form warga belum menampilkan unggah foto |
| 5 | Domain produksi | `[NAMA].vercel.app` |
