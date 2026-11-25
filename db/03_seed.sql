-- =====================================================================
-- SIGAP Malang
-- File   : 03_seed.sql (data contoh untuk demo)
-- Jalankan setelah 01_schema.sql dan 02_logic.sql
--
-- PERHATIAN:
-- - Nama orang, nomor telepon, plat nomor, dan kejadian adalah FIKTIF.
-- - Daftar kelurahan perlu dicocokkan dengan data resmi Pemkot/BPS Kota Malang.
-- - Koordinat rumah sakit dan unit adalah PERKIRAAN; cek ulang di peta.
-- =====================================================================

BEGIN;

-- ---------------------------------------------------------------------
-- wilayah: 5 kecamatan, 57 kelurahan
-- ---------------------------------------------------------------------
INSERT INTO wilayah (kecamatan, kelurahan) VALUES
-- Blimbing
('Blimbing','Arjosari'), ('Blimbing','Balearjosari'), ('Blimbing','Blimbing'), ('Blimbing','Bunulrejo'),
('Blimbing','Jodipan'), ('Blimbing','Kesatrian'), ('Blimbing','Pandanwangi'), ('Blimbing','Polehan'),
('Blimbing','Polowijen'), ('Blimbing','Purwantoro'), ('Blimbing','Purwodadi'),
-- Kedungkandang
('Kedungkandang','Arjowinangun'), ('Kedungkandang','Bumiayu'), ('Kedungkandang','Buring'),
('Kedungkandang','Cemorokandang'), ('Kedungkandang','Kedungkandang'), ('Kedungkandang','Kotalama'),
('Kedungkandang','Lesanpuro'), ('Kedungkandang','Madyopuro'), ('Kedungkandang','Mergosono'),
('Kedungkandang','Sawojajar'), ('Kedungkandang','Tlogowaru'), ('Kedungkandang','Wonokoyo'),
-- Klojen
('Klojen','Bareng'), ('Klojen','Gadingkasri'), ('Klojen','Kasin'), ('Klojen','Kauman'),
('Klojen','Kidul Dalem'), ('Klojen','Klojen'), ('Klojen','Oro-oro Dowo'), ('Klojen','Penanggungan'),
('Klojen','Rampal Celaket'), ('Klojen','Samaan'), ('Klojen','Sukoharjo'),
-- Lowokwaru
('Lowokwaru','Dinoyo'), ('Lowokwaru','Jatimulyo'), ('Lowokwaru','Ketawanggede'), ('Lowokwaru','Lowokwaru'),
('Lowokwaru','Merjosari'), ('Lowokwaru','Mojolangu'), ('Lowokwaru','Sumbersari'), ('Lowokwaru','Tasikmadu'),
('Lowokwaru','Tlogomas'), ('Lowokwaru','Tulusrejo'), ('Lowokwaru','Tunggulwulung'), ('Lowokwaru','Tunjungsekar'),
-- Sukun
('Sukun','Bakalan Krajan'), ('Sukun','Bandulan'), ('Sukun','Bandungrejosari'), ('Sukun','Ciptomulyo'),
('Sukun','Gadang'), ('Sukun','Karang Besuki'), ('Sukun','Kebonsari'), ('Sukun','Mulyorejo'),
('Sukun','Pisang Candi'), ('Sukun','Sukun'), ('Sukun','Tanjungrejo');

-- ---------------------------------------------------------------------
-- jenis_kejadian
-- ---------------------------------------------------------------------
INSERT INTO jenis_kejadian (nama, prioritas) VALUES
('Tabrakan antarkendaraan', 1),
('Menabrak pejalan kaki', 1),
('Kecelakaan kendaraan tunggal', 2),
('Tabrak lari', 1),
('Kecelakaan ringan tanpa korban luka', 3);

-- ---------------------------------------------------------------------
-- instansi (nama relawan masih placeholder)
-- ---------------------------------------------------------------------
INSERT INTO instansi (nama, jenis, tipe, no_kontak) VALUES
('PSC 119 Kota Malang',           'medis',  'pemerintah', '119'),
('Ambulans Relawan [NAMA KOMUNITAS A]', 'medis',  'relawan', '0812-0000-0001'),
('Ambulans Relawan [NAMA KOMUNITAS B]', 'medis',  'relawan', '0812-0000-0002'),
('Polresta Malang Kota',          'polisi', 'pemerintah', '110');

-- ---------------------------------------------------------------------
-- unit (lokasi awal perkiraan)
-- ---------------------------------------------------------------------
INSERT INTO unit (instansi_id, kode_unit, jenis, plat_nomor, lat, lng, lokasi_diperbarui_at) VALUES
(1, 'AMB-PSC-01', 'ambulans', 'N 1101 XA', -7.972500, 112.631800, now()),
(1, 'AMB-PSC-02', 'ambulans', 'N 1102 XA', -7.946800, 112.615600, now()),
(2, 'AMB-RLA-01', 'ambulans', 'N 2201 XB', -7.990100, 112.620400, now()),
(3, 'AMB-RLB-01', 'ambulans', 'N 3301 XC', -7.978300, 112.656900, now()),
(4, 'POL-01',     'polisi',   'N 4401 XD', -7.976400, 112.633600, now()),
(4, 'POL-02',     'polisi',   'N 4402 XD', -7.940200, 112.638300, now()),
(4, 'POL-03',     'polisi',   'N 4403 XD', -7.998600, 112.612100, now());

-- ---------------------------------------------------------------------
-- rumah_sakit (koordinat PERKIRAAN, cek ulang di peta)
-- ---------------------------------------------------------------------
INSERT INTO rumah_sakit (nama, alamat, lat, lng, punya_igd) VALUES
('RSUD Dr. Saiful Anwar',  '[ALAMAT]', -7.972300, 112.632000, true),
('RS Lavalette',           '[ALAMAT]', -7.969500, 112.641200, true),
('RS Panti Nirmala',       '[ALAMAT]', -7.991400, 112.632900, true),
('RSI Unisma',             '[ALAMAT]', -7.936600, 112.607400, true);

-- ---------------------------------------------------------------------
-- users (firebase_uid diisi placeholder; saat implementasi diganti uid asli)
-- ---------------------------------------------------------------------
INSERT INTO users (firebase_uid, nama, email, role, unit_id) VALUES
('seed-admin-1', 'Rina Admin',      'rina@admin.sigap.id',      'admin',    NULL),
('seed-admin-2', 'Bayu Admin',      'bayu@admin.sigap.id',      'admin',    NULL),
('seed-amb-1',   'Dimas Prasetyo',  'dimas@ambulans.sigap.id',  'ambulans', 1),
('seed-amb-2',   'Laila Fitri',     'laila@ambulans.sigap.id',  'ambulans', 2),
('seed-amb-3',   'Yoga Saputra',    'yoga@ambulans.sigap.id',   'ambulans', 3),
('seed-pol-1',   'Aiptu Hendra',    'hendra@polisi.sigap.id',   'polisi',   5),
('seed-pol-2',   'Briptu Sari',     'sari@polisi.sigap.id',     'polisi',   6),
('seed-user-1',  'Andi Wijaya',     'andi.wijaya@example.com',  'user',     NULL),
('seed-user-2',  'Putri Lestari',   'putri.lestari@example.com', 'user',     NULL),
('seed-user-3',  'Fajar Nugroho',   'fajar@example.com',        'user',     NULL);

COMMIT;

-- =====================================================================
-- SKENARIO: tiga insiden selesai + satu insiden yang sedang ditangani
-- Waktu ditulis eksplisit agar view waktu respons punya angka.
-- =====================================================================

-- Insiden 1: tabrakan di Dinoyo, dua laporan (satu duplikat)
BEGIN;
SET LOCAL app.user_id = '1';
INSERT INTO laporan_masuk (pelapor_id, sumber, no_hp_pelapor, lat, lng, deskripsi, waktu_masuk) VALUES
(8, 'web', '0813-1111-0001', -7.944900, 112.615200, 'Motor dan mobil bertabrakan, satu orang tidak sadar', '2026-11-02 07:12+07'),
(9, 'web', '0813-1111-0002', -7.945000, 112.615400, 'Ada kecelakaan di depan kampus, macet', '2026-11-02 07:14+07');
INSERT INTO insiden (jenis_kejadian_id, wilayah_id, dibuat_oleh, lat, lng, alamat, waktu_kejadian, jumlah_korban, tingkat_keparahan)
VALUES (1, (SELECT id FROM wilayah WHERE kelurahan = 'Dinoyo'), 1, -7.944900, 112.615200,
        'Jl. MT Haryono, Dinoyo', '2026-11-02 07:10+07', 2, 'berat');
UPDATE laporan_masuk SET status = 'terverifikasi', insiden_id = 1, diverifikasi_oleh = 1 WHERE id = 1;
UPDATE laporan_masuk SET status = 'duplikat',      insiden_id = 1, diverifikasi_oleh = 1 WHERE id = 2;
INSERT INTO penugasan (insiden_id, unit_id, rumah_sakit_id, ditugaskan_oleh, waktu_ditugaskan)
VALUES (1, 2, 4, 1, '2026-11-02 07:16+07'),
       (1, 6, NULL, 1, '2026-11-02 07:16+07');
COMMIT;

BEGIN;
SET LOCAL app.user_id = '4';
UPDATE penugasan SET status = 'berangkat', waktu_berangkat = '2026-11-02 07:17+07' WHERE id = 1;
UPDATE penugasan SET status = 'di_lokasi', waktu_tiba      = '2026-11-02 07:25+07' WHERE id = 1;
UPDATE penugasan SET status = 'selesai',   waktu_selesai   = '2026-11-02 07:58+07' WHERE id = 1;
COMMIT;
BEGIN;
SET LOCAL app.user_id = '7';
UPDATE penugasan SET status = 'berangkat', waktu_berangkat = '2026-11-02 07:18+07' WHERE id = 2;
UPDATE penugasan SET status = 'di_lokasi', waktu_tiba      = '2026-11-02 07:27+07' WHERE id = 2;
UPDATE penugasan SET status = 'selesai',   waktu_selesai   = '2026-11-02 08:30+07' WHERE id = 2;
COMMIT;
UPDATE insiden SET status = 'selesai' WHERE id = 1;

-- Insiden 2: pejalan kaki tertabrak di Klojen, laporan dari 112
BEGIN;
SET LOCAL app.user_id = '2';
INSERT INTO laporan_masuk (sumber, no_hp_pelapor, lat, lng, deskripsi, waktu_masuk)
VALUES ('112', '0813-2222-0003', -7.976800, 112.633100, 'Pejalan kaki tertabrak motor, luka di kaki', '2026-11-05 18:40+07');
INSERT INTO insiden (jenis_kejadian_id, wilayah_id, dibuat_oleh, lat, lng, alamat, waktu_kejadian, jumlah_korban, tingkat_keparahan)
VALUES (2, (SELECT id FROM wilayah WHERE kelurahan = 'Kauman'), 2, -7.976800, 112.633100,
        'Jl. Kauman', '2026-11-05 18:35+07', 1, 'sedang');
UPDATE laporan_masuk SET status = 'terverifikasi', insiden_id = 2, diverifikasi_oleh = 2 WHERE id = 3;
INSERT INTO penugasan (insiden_id, unit_id, rumah_sakit_id, ditugaskan_oleh, waktu_ditugaskan)
VALUES (2, 1, 1, 2, '2026-11-05 18:43+07');
UPDATE penugasan SET status = 'berangkat', waktu_berangkat = '2026-11-05 18:44+07' WHERE id = 3;
UPDATE penugasan SET status = 'di_lokasi', waktu_tiba      = '2026-11-05 18:49+07' WHERE id = 3;
UPDATE penugasan SET status = 'selesai',   waktu_selesai   = '2026-11-05 19:20+07' WHERE id = 3;
UPDATE insiden SET status = 'selesai' WHERE id = 2;
COMMIT;

-- Insiden 3: kendaraan tunggal di Sukun
BEGIN;
SET LOCAL app.user_id = '1';
INSERT INTO laporan_masuk (pelapor_id, sumber, lat, lng, deskripsi, waktu_masuk)
VALUES (10, 'web', -7.993500, 112.613800, 'Motor jatuh sendiri di tikungan, pengendara luka', '2026-11-12 22:05+07');
INSERT INTO insiden (jenis_kejadian_id, wilayah_id, dibuat_oleh, lat, lng, alamat, waktu_kejadian, jumlah_korban, tingkat_keparahan)
VALUES (3, (SELECT id FROM wilayah WHERE kelurahan = 'Sukun'), 1, -7.993500, 112.613800,
        'Jl. S. Supriadi', '2026-11-12 22:00+07', 1, 'ringan');
UPDATE laporan_masuk SET status = 'terverifikasi', insiden_id = 3, diverifikasi_oleh = 1 WHERE id = 4;
INSERT INTO penugasan (insiden_id, unit_id, rumah_sakit_id, ditugaskan_oleh, waktu_ditugaskan)
VALUES (3, 3, 3, 1, '2026-11-12 22:09+07'),
       (3, 7, NULL, 1, '2026-11-12 22:10+07');
UPDATE penugasan SET status = 'berangkat', waktu_berangkat = '2026-11-12 22:10+07' WHERE id = 4;
UPDATE penugasan SET status = 'di_lokasi', waktu_tiba      = '2026-11-12 22:21+07' WHERE id = 4;
UPDATE penugasan SET status = 'selesai',   waktu_selesai   = '2026-11-12 22:55+07' WHERE id = 4;
UPDATE penugasan SET status = 'berangkat', waktu_berangkat = '2026-11-12 22:12+07' WHERE id = 5;
UPDATE penugasan SET status = 'di_lokasi', waktu_tiba      = '2026-11-12 22:24+07' WHERE id = 5;
UPDATE penugasan SET status = 'selesai',   waktu_selesai   = '2026-11-12 23:10+07' WHERE id = 5;
UPDATE insiden SET status = 'selesai' WHERE id = 3;
COMMIT;

-- Insiden 4: sedang ditangani (POL-01 masih bertugas), ada satu laporan spam
BEGIN;
SET LOCAL app.user_id = '2';
INSERT INTO laporan_masuk (pelapor_id, sumber, lat, lng, deskripsi, waktu_masuk) VALUES
(8, 'web', -7.957000, 112.638500, 'Tabrakan dua mobil di perempatan, tidak ada korban parah', now() - INTERVAL '12 minutes'),
(9, 'web', -7.960000, 112.640000, 'tes tes', now() - INTERVAL '10 minutes');
INSERT INTO insiden (jenis_kejadian_id, wilayah_id, dibuat_oleh, lat, lng, alamat, waktu_kejadian, jumlah_korban, tingkat_keparahan)
VALUES (5, (SELECT id FROM wilayah WHERE kelurahan = 'Blimbing'), 2, -7.957000, 112.638500,
        'Perempatan Jl. Borobudur', now() - INTERVAL '15 minutes', 0, 'ringan');
UPDATE laporan_masuk SET status = 'terverifikasi', insiden_id = 4, diverifikasi_oleh = 2 WHERE id = 5;
UPDATE laporan_masuk SET status = 'ditolak', diverifikasi_oleh = 2 WHERE id = 6;
INSERT INTO penugasan (insiden_id, unit_id, ditugaskan_oleh, waktu_ditugaskan)
VALUES (4, 5, 2, now() - INTERVAL '9 minutes');
COMMIT;

-- Contoh langganan Web Push (endpoint dan kunci FIKTIF)
INSERT INTO langganan_notifikasi (user_id, endpoint, kunci_p256dh, kunci_auth, perangkat) VALUES
(4, 'https://push.example/contoh-laila-hp', 'contoh-p256dh-1', 'contoh-auth-1', 'Chrome di Android'),
(7, 'https://push.example/contoh-sari-hp',  'contoh-p256dh-2', 'contoh-auth-2', 'Safari di iPhone (dipasang ke layar utama)');
