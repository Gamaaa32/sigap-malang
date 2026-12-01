# Roadmap SIGAP Malang

Setiap tahap selesai jika fiturnya berjalan di lokal, `npm run lint` dan `npm run build` lolos, dan sudah dicoba di lebar HP (360 sampai 390 px).

| Tahap | Isi | Selesai jika |
| --- | --- | --- |
| 0. Fondasi | Inisialisasi Next.js + TypeScript + Tailwind, token desain, font, `lib/db.ts`, `.env.local`, database lokal dari `db/` | Halaman kosong tampil dengan font dan warna SIGAP; `SELECT` dari database berhasil |
| 1. Auth dan role | Firebase klien, `/api/session`, session cookie, `requireRole`, halaman masuk/daftar, redirect per role | Keempat akun contoh masuk ke halaman yang benar; akses silang ditolak di server |
| 2. Publik dan warga | Peta Leaflet dari `v_titik_rawan`, form laporan + Geolocation, Laporanku | Laporan warga masuk ke `laporan_masuk` dengan sumber `web` |
| 3. Dispatch admin | Antrean, verifikasi/gabung/tolak, input laporan 112, saran unit & RS, penugasan, tabel penugasan aktif | Penugasan ganda ditolak dengan pesan jelas; riwayat status terisi |
| 4. Petugas | Beranda, tugas aktif, stepper status, pilih RS, riwayat, akun, kirim lokasi, ketersediaan | Alur ditugaskan → selesai berjalan; unit kembali tersedia |
| 5. Web Push dan PWA | Manifest, service worker, VAPID, simpan langganan, kirim saat penugasan, notifikasi uji | Notifikasi muncul di HP Android saat website tertutup |
| 6. Data master dan laporan | Buat/nonaktifkan akun petugas, kelola unit, laporan waktu respons, unduh CSV | Akun petugas baru bisa login dengan kata sandi sementara |
| 7. Deploy dan laporan | Neon + Vercel (sin1), Firebase authorized domain, uji end-to-end, ERD dan screenshot untuk laporan | Demo penuh berjalan di URL Vercel |

## Usulan pembagian tugas (sesuaikan jumlah anggota)

| Peran | Tahap utama |
| --- | --- |
| Database | 0 (database), 3 (query dispatch), 6 (laporan), penyesuaian SQL dan dokumentasi ERD |
| Backend + auth | 1, 5, API di tahap 3 dan 4 |
| Frontend publik/warga | 2, komponen dasar di tahap 0 |
| Frontend admin/petugas | Tampilan tahap 3, 4, 6 |
| Laporan dan riset | Sumber data resmi, wawancara NCC 112 / PSC 119, penulisan laporan |

## Urutan kritis

Tahap 0 dan 1 harus selesai lebih dulu karena semua halaman bergantung pada koneksi database dan pengecekan role. Setelah itu tahap 2, 3, dan 4 bisa dikerjakan paralel.
