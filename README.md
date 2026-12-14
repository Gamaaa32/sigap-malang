# SIGAP Malang

Sistem dispatch ambulans dan polisi untuk kecelakaan lalu lintas di Kota Malang, berbasis website.

Laporan masuk → diverifikasi admin → sistem menyarankan ambulans dan polisi terdekat yang tersedia → status dipantau sampai selesai → data insiden membentuk peta titik rawan.

SIGAP **tidak menggantikan telepon 112**. SIGAP adalah alat bantu koordinasi antara pengguna, polisi, ambulan.

Proyek akhir mata kuliah Database Lab, Binus @Malang (PostgreSQL).

## Dokumen

| File | Isi |
| --- | --- |
| `docs/PRD.md` | Kebutuhan produk: masalah, aktor, fitur, kriteria penerimaan, batasan |
| `docs/ARSITEKTUR.md` | Stack, struktur folder, alur login, daftar route dan API, Web Push |
| `docs/DATABASE.md` | 12 tabel, relasi (ERD), constraint, trigger, view, fungsi |
| `docs/DESIGN.md` | Design token, komponen, daftar layar dan route-nya |
| `docs/ROADMAP.md` | Tahapan pengerjaan dan pembagian tugas tim |
| `db/` | Skrip SQL yang sudah diuji di PostgreSQL 16 |
| `design/fluent/` | Sumber desain tiap layar (referensi markup dan gaya) |

## Stack

- Next.js (App Router) + TypeScript + Tailwind CSS: frontend dan backend dalam satu aplikasi
- PostgreSQL: lokal saat pengembangan, Neon (region Singapura) saat produksi
- Driver `pg` dengan raw SQL berparameter (tanpa ORM)
- Firebase Authentication: login; role disimpan di tabel `users`
- Web Push (VAPID, `web-push`) + PWA: notifikasi tugas darurat untuk petugas
- Leaflet + OpenStreetMap: peta
- Vercel: deployment, region fungsi Singapura (`sin1`)

## Menjalankan database lokal

```bash
createdb sigap
psql -d sigap -f db/01_schema.sql
psql -d sigap -f db/02_logic.sql
psql -d sigap -f db/03_seed.sql
psql -d sigap -f db/04_uji.sql   # opsional: skenario uji
```

## Menjalankan aplikasi

```bash
cp .env.example .env.local   # isi nilainya
npm install
npm run vapid:buat      # sekali saja: kunci Web Push ke .env.local
npm run firebase:seed   # akun contoh di Firebase, hanya untuk database lokal
npm run dev
```

## Tim

| NIM | Anggota | Kontribusi |
| --- | --- | --- |
| 2902566856 | Bunyanuddin Nu'man | Ide dan diskusi rancangan sistem |
| 2902625921 | Efraim Marvel Oentoro | Ide dan diskusi rancangan sistem |
| 2902648553 | Nyoman Duta Gama Trinugraha Giri | Ide, diskusi rancangan, dan implementasi aplikasi serta database |

Ide dan keputusan rancangan dibahas bersama. Implementasi kode tercatat di riwayat commit.
