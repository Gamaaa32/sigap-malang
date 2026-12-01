# Database SIGAP Malang

PostgreSQL 14+ (diuji di PostgreSQL 16). Sumber kebenaran: `db/01_schema.sql` dan `db/02_logic.sql`. Hasil uji: `db/hasil_uji_postgres16.txt`.

Urutan menjalankan: `01_schema.sql` → `02_logic.sql` → `03_seed.sql` → `04_uji.sql` (opsional).

## Tabel (12)

| No | Tabel | Fungsi |
| --- | --- | --- |
| 1 | `instansi` | Pemilik unit: PSC 119, kepolisian, ambulans relawan |
| 2 | `unit` | Ambulans dan kendaraan polisi, status dan lokasi terakhir |
| 3 | `users` | Akun keempat aktor; `firebase_uid`, role, `unit_id` untuk petugas |
| 4 | `wilayah` | Kecamatan + kelurahan Kota Malang (gabungan, sesuai saran aslab) |
| 5 | `jenis_kejadian` | Kategori kecelakaan dan prioritas |
| 6 | `rumah_sakit` | Tujuan ambulans, koordinat, punya IGD |
| 7 | `laporan_masuk` | Laporan mentah dari web atau 112 |
| 8 | `insiden` | Kecelakaan terverifikasi; sumber peta titik rawan |
| 9 | `penugasan` | Unit yang dikirim ke insiden, waktu tiap status |
| 10 | `riwayat_status_penugasan` | Jejak audit, diisi trigger |
| 11 | `langganan_notifikasi` | Alamat Web Push per perangkat petugas |
| 12 | `cctv` | Lokasi CCTV lalu lintas Pemkot Malang (nama ruas, kecamatan, koordinat, aktif) |

## ERD

```mermaid
erDiagram
  instansi ||--o{ unit : memiliki
  unit ||--o{ users : "ditempati petugas"
  users ||--o{ laporan_masuk : melapor
  users ||--o{ laporan_masuk : memverifikasi
  insiden ||--o{ laporan_masuk : "digabung ke"
  jenis_kejadian ||--o{ insiden : mengkategorikan
  wilayah ||--o{ insiden : "terjadi di"
  users ||--o{ insiden : membuat
  insiden ||--o{ penugasan : menangani
  unit ||--o{ penugasan : ditugaskan
  rumah_sakit ||--o{ penugasan : "tujuan ambulans"
  users ||--o{ penugasan : menugaskan
  penugasan ||--o{ riwayat_status_penugasan : mencatat
  users ||--o{ langganan_notifikasi : berlangganan
```

## Aturan yang ditegakkan database

**CHECK constraint**
- `users.role_sesuai_email`: admin ↔ `@admin.sigap.id`, polisi ↔ `@polisi.sigap.id`, ambulans ↔ `@ambulans.sigap.id`, user ↔ selain `*.sigap.id`.
- `users.petugas_punya_unit`: polisi dan ambulans wajib punya `unit_id`; admin dan user tidak.
- `wilayah.kecamatan`: hanya Blimbing, Kedungkandang, Klojen, Lowokwaru, Sukun.
- `laporan_masuk`: sumber `web` wajib punya pelapor; status `terverifikasi`/`duplikat` wajib punya `insiden_id`; laporan yang sudah diproses wajib punya `diverifikasi_oleh`.
- `penugasan`: urutan waktu masuk akal (berangkat ≥ ditugaskan, tiba ≥ berangkat).
- Rentang koordinat, jumlah korban ≥ 0, enum status.

**Partial unique index**
- `satu_tugas_aktif_per_unit`: satu unit hanya boleh punya satu penugasan berstatus `ditugaskan`, `berangkat`, atau `di_lokasi`.
- `satu_unit_per_insiden`: unit yang sama tidak ditugaskan dua kali ke insiden yang sama (kecuali yang dibatalkan).

**Trigger** (`02_logic.sql`)
| Trigger | Kapan | Efek |
| --- | --- | --- |
| `cek_unit_instansi` | insert/update unit | jenis unit harus cocok dengan jenis instansi |
| `cek_unit_petugas` | insert/update users | polisi hanya di unit polisi, ambulans di unit ambulans |
| `validasi_penugasan_baru` | before insert penugasan | insiden belum selesai (dikunci lebih dulu, `FOR NO KEY UPDATE`), unit harus `tersedia` (baris dikunci `FOR UPDATE`), RS hanya untuk ambulans |
| `validasi_status_penugasan` | before update penugasan | status hanya maju; mengisi waktu otomatis |
| `setelah_status_penugasan` | after insert/update status | catat riwayat, ubah status unit, insiden `aktif` → `ditangani` |

`diubah_oleh` di riwayat diisi dari `current_setting('app.user_id')`. Aplikasi wajib mengaturnya di awal transaksi.

**Fungsi**
- `jarak_km(lat1, lng1, lat2, lng2)`: haversine, jarak garis lurus.
- `cari_unit_terdekat(lat, lng, jenis, limit)`: unit `tersedia` terdekat.
- `cari_rs_terdekat(lat, lng, limit)`: rumah sakit ber-IGD terdekat.
- `cari_cctv_terdekat(lat, lng, radius_km, limit)`: CCTV aktif terdekat dalam radius (1 km), dipakai panel penugasan admin dan halaman tugas petugas.
- `cari_insiden_dekat(lat, lng, radius_km)`: insiden `aktif`/`ditangani` dalam radius (petunjuk duplikat di antrean admin, radius 0,5 km).
- `titik_rawan(p_sejak)`: data peta publik (filter 30 hari / 12 bulan). Hanya insiden `selesai`, koordinat dibulatkan 3 desimal, jenis tersering (`MODE() WITHIN GROUP`), dan ruas hanya jika muncul pada minimal dua insiden.
- `jam_rawan(p_sejak)`: rentang 2 jam (WIB) dengan insiden `selesai` terbanyak sejak `p_sejak`.
- `ringkasan_waktu_respons(p_sejak)`: seperti `v_ringkasan_waktu_respons`, hanya penugasan sejak `p_sejak`.
- `rekap_instansi(p_sejak)`: jumlah penugasan, median tiba, terlama, dan dibatalkan per instansi (instansi tanpa penugasan tetap muncul).
- `insiden_per_minggu(p_minggu)`: jumlah insiden per minggu (Senin-Minggu, WIB); minggu kosong muncul sebagai 0.

**View**
- `v_waktu_respons`: per penugasan: menit dispatch, tempuh, total.
- `v_ringkasan_waktu_respons`: per kecamatan dan jenis unit: jumlah, rata-rata, median (`PERCENTILE_CONT`), terlama.
- `v_titik_rawan`: per kelurahan: jumlah insiden, berat, korban, titik tengah. Tanpa data pelapor.
- `v_penugasan_aktif`: untuk dashboard admin dan petugas.

## Data contoh (`03_seed.sql`)

57 kelurahan, 5 jenis kejadian, 4 instansi, 7 unit, 4 rumah sakit, 10 akun, 4 skenario insiden, 2 langganan push fiktif. Nama, nomor telepon, plat, dan endpoint push adalah **fiktif**. Daftar kelurahan dan koordinat RS perlu dicocokkan dengan data resmi.

## Perubahan yang sudah diterapkan

PRD bagian 9 no. 1 (disetujui Tahap 2): `laporan_masuk` mendapat dua kolom isian form warga.

```sql
jenis_kejadian_id INT REFERENCES jenis_kejadian(id),   -- NULL = "Tidak yakin"
perkiraan_korban  SMALLINT CHECK (perkiraan_korban >= 0)
```

Uji tambahan ada di `db/04_uji.sql` bagian 12 sampai 20.

Tabel `cctv` (1 Desember 2026): lokasi 251 kamera dari portal resmi https://cctv.malangkota.go.id/sebaran-cctv, diisi oleh `db/05_data_cctv.sql`. Constraint: kecamatan hanya lima kecamatan Kota Malang, koordinat dalam rentang, satu titik satu kamera (`UNIQUE (lat, lng)`). SIGAP hanya menyimpan lokasi; video tetap ditonton di portal resmi karena server Pemkot menolak stream diputar dari situs lain. Lokasi CCTV terbuka untuk semua peran: peta publik (pengunjung dan warga), Dispatch (admin), dan halaman tugas (polisi, ambulans). Uji ada di `db/04_uji.sql` bagian 21 dan 22.

Database yang sudah berisi data dipasangi lewat migrasi yang aman diulang:

```bash
npm run db:migrasi -- db/migrasi/2026-12-01_cctv.sql        # .env.local
npm run db:migrasi:neon -- db/migrasi/2026-12-01_cctv.sql   # .env.neon (produksi)
```

Untuk menguji skema dari nol tanpa menyentuh data yang dipakai, `npm run db:uji:bersih` membuat database sementara di PostgreSQL lokal, memasang 01, 02, 03, 05, menjalankan 04_uji.sql, lalu menghapusnya.
