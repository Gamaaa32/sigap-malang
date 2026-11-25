# Arsitektur — SIGAP Malang

## Gambaran

```
Browser (desktop / HP, PWA)
  │  Firebase Auth (login) ──► Firebase
  │  Service worker (Web Push) ◄── Push service browser ◄── server (web-push, VAPID)
  ▼
Next.js di Vercel (sin1)
  ├─ Server Components / Server Actions / Route Handlers (runtime Node.js)
  ├─ firebase-admin: verifikasi token, session cookie, buat akun petugas
  └─ pg Pool ──► PostgreSQL Neon (Singapura, connection string pooled)
```

## Stack dan paket

| Kebutuhan | Paket |
| --- | --- |
| Framework | `next`, `react`, `react-dom`, TypeScript |
| Gaya | `tailwindcss` |
| Database | `pg`, `@types/pg` |
| Validasi | `zod` |
| Auth | `firebase` (klien), `firebase-admin` (server) |
| Push | `web-push`, `@types/web-push` |
| Peta | `leaflet`, `react-leaflet`, `@types/leaflet` |

Pakai versi stabil terbaru saat instalasi. Route yang memakai `pg` atau `firebase-admin` harus berjalan di runtime Node.js, bukan Edge.

## Struktur folder

```
app/
  (publik)/page.tsx                 peta titik rawan
  masuk/page.tsx  daftar/page.tsx
  (warga)/lapor  (warga)/laporanku  (warga)/akun    (role: user)
  admin/page.tsx                                    dispatch (role: admin)
  admin/petugas/page.tsx  admin/unit/page.tsx  admin/laporan/page.tsx
  petugas/page.tsx                                  beranda (role: polisi|ambulans)
  petugas/tugas/page.tsx  petugas/riwayat/page.tsx  petugas/akun/page.tsx
  api/...                                           lihat tabel API
  manifest.ts                                       manifest PWA
lib/
  db.ts            Pool + helper query() dan withTransaction(userId, fn)
  auth.ts          getSessionUser(), requireRole(...roles)
  firebase-admin.ts  firebase-client.ts
  push.ts          kirimPushKeUnit(unitId, payload)
  queries/         satu file per domain (laporan.ts, insiden.ts, penugasan.ts, ...)
components/        komponen UI (Button, Chip, StatusStepper, Peta, ...)
public/sw.js       service worker (push + notificationclick)
db/                skrip SQL
```

## Alur login

1. Klien login dengan Firebase dan mendapat ID token.
2. Klien mengirim token ke `POST /api/session`.
3. Server memverifikasi token (`verifyIdToken`), mencari `users` berdasarkan `firebase_uid`, menolak jika tidak ada atau `aktif = false`.
4. Server membuat session cookie Firebase (`createSessionCookie`) dan menyimpannya sebagai cookie `httpOnly`.
5. Setiap halaman/handler terlindungi memanggil `requireRole(...)`, yang memverifikasi cookie (`verifySessionCookie`, dengan pengecekan pencabutan) lalu membaca role dari database.
6. Redirect setelah login: `admin` → `/admin`, `polisi`/`ambulans` → `/petugas`, `user` → `/lapor`.

Pendaftaran warga: Firebase membuat akun, lalu `POST /api/daftar` memasukkan baris `users` dengan role `user`. Server menolak email `*.sigap.id`.

Pembuatan akun petugas (admin): server memakai `firebase-admin` `createUser` dengan kata sandi sementara, lalu `INSERT INTO users` dalam transaksi. Jika insert gagal, akun Firebase yang baru dibuat dihapus.

Kata sandi sementara: akun yang dibuat atau direset admin diberi custom claim Firebase `wajib_ganti_sandi` (tanpa kolom baru). `requireRole` mengarahkannya ke `/ganti-sandi`, dan `requireRoleApi` membalas 403, jadi tidak bisa dilewati dari URL lain atau API. `POST /api/ganti-sandi` memeriksa sandi lama di server, menghapus penanda, mencabut sesi lain, lalu membuat sesi baru.

Nonaktif: `users.aktif`, status login Firebase, dan pencabutan sesi berubah bersama; jika Firebase gagal, transaksi di-`ROLLBACK`. Ditolak untuk akun sendiri dan untuk satu-satunya petugas di unit yang sedang bertugas. Baris semua admin dikunci, jadi dua admin tidak bisa saling menonaktifkan bersamaan.

## Akses database

- Semua query lewat `query(sql, params)` dengan parameter `$1...$n`.
- Perubahan yang menyentuh trigger memakai `withTransaction(userId, fn)`:

```ts
await client.query('BEGIN');
await client.query("SELECT set_config('app.user_id', $1, true)", [String(userId)]);
// ... query lain ...
await client.query('COMMIT');
```

`set_config(..., true)` setara `SET LOCAL` dan aman dipakai dengan connection pooler Neon (mode transaksi).

- Kesalahan constraint dipetakan ke pesan bahasa Indonesia, misalnya `unique_violation` pada `satu_tugas_aktif_per_unit` → "Unit ini sedang bertugas".
  Pemetaannya ada di `lib/galat-db.ts`; pesan `RAISE EXCEPTION` dari trigger (sudah berbahasa Indonesia) diteruskan apa adanya.
- Aksi admin yang memproses laporan mengunci barisnya dengan `SELECT ... FOR UPDATE`; admin kedua yang memproses laporan yang sama mendapat 409.
- Batas 1 laporan per 2 menit dijaga `pg_advisory_xact_lock` per pelapor, karena `NOT EXISTS` saja lolos saat permintaan bersamaan.
- Urutan kunci penugasan: insiden, lalu unit menurut id, agar tidak deadlock.
- Penugasan beberapa unit sekaligus berjalan dalam satu transaksi: semua unit ditugaskan atau tidak sama sekali.

## Daftar API (Route Handlers)

| Method dan path | Role | Fungsi |
| --- | --- | --- |
| `POST /api/session`, `DELETE /api/session` | semua | masuk / keluar |
| `POST /api/daftar` | publik | daftar warga |
| `GET /api/titik-rawan?periode=30h|12b` | publik | data peta (fungsi `titik_rawan()` dan `jam_rawan()`) |
| `POST /api/laporan` | user | kirim laporan (lokasi wajib di Kota Malang, maks. 1 laporan per 2 menit) |
| `GET /api/laporan/saya` | user | Laporanku |
| `POST /api/admin/laporan` | admin | input laporan dari 112 |
| `POST /api/admin/laporan/[id]/verifikasi` | admin | buat insiden dari laporan |
| `POST /api/admin/laporan/[id]/gabung` | admin | tandai duplikat ke insiden |
| `POST /api/admin/laporan/[id]/tolak` | admin | tolak laporan |
| `GET /api/admin/insiden/[id]/saran` | admin | unit dan RS terdekat |
| `POST /api/admin/penugasan` | admin | tugaskan unit (+ kirim Web Push) |
| `POST /api/admin/penugasan/[id]/batal` | admin | batalkan penugasan |
| `POST /api/admin/insiden/[id]/selesai` | admin | tutup insiden (ditolak jika masih ada unit bertugas) |
| `POST /api/admin/akun`, `PATCH /api/admin/akun/[id]` | admin | buat / aktifkan / nonaktifkan akun |
| `POST /api/admin/akun/[id]/sandi` | admin | kata sandi sementara baru untuk petugas yang lupa |
| `POST /api/admin/unit`, `PATCH /api/admin/unit/[id]` | admin | tambah unit / tersedia ↔ nonaktif |
| `GET /api/admin/laporan/csv?periode=30h\|3b\|12b` | admin | unduh waktu respons (pemisah `;`, koma desimal) |
| `POST /api/ganti-sandi` | semua yang masuk | ganti kata sandi; tetap boleh dipakai akun bersandi sementara |
| `PATCH /api/petugas/penugasan/[id]/status` | polisi, ambulans | majukan status (+ RS untuk ambulans) |
| `POST /api/petugas/lokasi` | polisi, ambulans | kirim lokasi (maks. 1x per 30 detik) |
| `PATCH /api/petugas/ketersediaan` | polisi, ambulans | tersedia ↔ nonaktif (ditolak jika ada tugas aktif) |
| `POST /api/push/langganan`, `DELETE /api/push/langganan` | polisi, ambulans | simpan / hapus langganan Web Push |
| `POST /api/push/uji` | polisi, ambulans | notifikasi uji ke perangkat sendiri |

Petugas hanya boleh mengubah penugasan milik unitnya sendiri (cek `users.unit_id = penugasan.unit_id`).

## Web Push

- Kunci VAPID dari `npm run vapid:buat` (ditambahkan ke `.env.local`, tidak dicetak). Mengganti kunci membuat semua langganan lama tidak berlaku.
- `public/sw.js` menangani event `push` (menampilkan notifikasi dengan `requireInteraction: true`, `actions`) dan `notificationclick` (membuka `/petugas/tugas` atau tautan rute).
- Pengiriman terjadi setelah transaksi penugasan `COMMIT`, ke semua baris `langganan_notifikasi` aktif milik user yang `unit_id`-nya sama.
- Pengiriman memakai `after()` dari Next.js setelah `COMMIT`: respons ke admin tidak menunggu push, dan penugasan yang di-`ROLLBACK` tidak mengirim apa pun. TTL 10 menit, urgency `high`.
- Respons 404/410 → `aktif = false`. Error lain (jaringan, 5xx) hanya dicatat di log; langganan tetap aktif.
- Endpoint hanya diterima dari layanan push resmi (FCM, Mozilla, Apple, Windows) lewat HTTPS, dicek saat disimpan dan saat dikirim, untuk mencegah SSRF. Dua langganan seed (`push.example`) karena itu selalu dilewati.
- `endpoint` unik per browser: jika petugas lain masuk di perangkat yang sama, langganan berpindah pemilik. Tombol Keluar mematikan langganan perangkat itu (ditunggu maksimal 3 detik).
- iPhone: hanya setelah website dipasang ke Layar Utama. Tampilkan petunjuknya di beranda petugas.

## Lokasi unit

`navigator.geolocation.watchPosition` di halaman petugas, kirim ke `/api/petugas/lokasi` paling sering tiap 30 detik. Lokasi tidak terkirim saat halaman ditutup; tampilkan waktu "terakhir terkirim".
Server menolak kiriman yang lebih rapat dari 25 detik (toleransi 5 detik untuk jitter timer), dicek di query `UPDATE unit ... WHERE lokasi_diperbarui_at <= now() - interval` sehingga atomik. Pengirim lokasi baru dipasang setelah role petugas dicek di server.

Status penugasan: petugas cukup `UPDATE penugasan SET status = ...` untuk penugasan milik unitnya (unit lain → 404). Mengirim status yang sama dua kali tidak mengubah apa pun (trigger mengabaikannya), jadi ketukan ganda aman.

Ketersediaan: `tersedia` ↔ `nonaktif` lewat `UPDATE unit ... WHERE status <> 'bertugas' AND NOT EXISTS (penugasan aktif)`. Status `bertugas` hanya diatur trigger.

## Keamanan

- Header di `next.config.ts`: `frame-ancestors 'none'`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`. Origin tetap dikirim karena tile OpenStreetMap mewajibkan Referer.
- Saran unit menampilkan umur lokasi dan jumlah petugas. Unit tanpa petugas atau berlokasi lebih dari 30 menit tidak dipilih otomatis.
- Akun Firebase berdomain petugas tanpa baris `users` digantikan saat admin membuat akun itu (API key Firebase bersifat publik).

## Deployment

- Vercel: hubungkan repo GitHub, set environment variable dari `.env.example`, atur region fungsi ke `sin1`.
- Neon lewat Vercel Marketplace (region Singapura); jalankan `db/01..03` ke database Neon dengan `psql`. Jangan jalankan `firebase:seed` (hanya untuk database lokal); buat admin pertama dengan `npm run admin:buat -- "Nama" nama.email`.
- Firebase: tambahkan domain Vercel ke Authorized domains.
