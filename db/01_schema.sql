-- =====================================================================
-- SIGAP Malang: Sistem Dispatch Ambulans & Polisi untuk Kecelakaan
-- Lalu Lintas di Kota Malang
-- File   : 01_schema.sql (tabel, constraint, index)
-- DBMS   : PostgreSQL 14+ (diuji di PostgreSQL 16)
-- Urutan : 01_schema.sql -> 02_logic.sql -> 03_seed.sql
-- =====================================================================

DROP TABLE IF EXISTS cctv, langganan_notifikasi, riwayat_status_penugasan, penugasan, laporan_masuk, insiden,
                     rumah_sakit, jenis_kejadian, wilayah, users, unit, instansi CASCADE;

-- ---------------------------------------------------------------------
-- 1. instansi: pemilik unit (PSC 119, kepolisian, ambulans relawan)
-- ---------------------------------------------------------------------
CREATE TABLE instansi (
    id          SERIAL PRIMARY KEY,
    nama        VARCHAR(100) NOT NULL UNIQUE,
    jenis       VARCHAR(10)  NOT NULL CHECK (jenis IN ('medis', 'polisi')),
    tipe        VARCHAR(12)  NOT NULL CHECK (tipe IN ('pemerintah', 'relawan')),
    no_kontak   VARCHAR(20)
);

-- ---------------------------------------------------------------------
-- 2. unit: ambulans atau kendaraan polisi
-- ---------------------------------------------------------------------
CREATE TABLE unit (
    id                    SERIAL PRIMARY KEY,
    instansi_id           INT          NOT NULL REFERENCES instansi(id),
    kode_unit             VARCHAR(20)  NOT NULL UNIQUE,
    jenis                 VARCHAR(10)  NOT NULL CHECK (jenis IN ('ambulans', 'polisi')),
    plat_nomor            VARCHAR(15)  NOT NULL UNIQUE,
    status                VARCHAR(10)  NOT NULL DEFAULT 'tersedia'
                          CHECK (status IN ('tersedia', 'bertugas', 'nonaktif')),
    lat                   NUMERIC(9,6) CHECK (lat BETWEEN -90 AND 90),
    lng                   NUMERIC(9,6) CHECK (lng BETWEEN -180 AND 180),
    lokasi_diperbarui_at  TIMESTAMPTZ,
    -- lokasi harus lengkap (lat dan lng sama-sama terisi atau sama-sama kosong)
    CHECK ((lat IS NULL) = (lng IS NULL))
);

-- ---------------------------------------------------------------------
-- 3. users: akun keempat aktor. Password dikelola Firebase Authentication.
-- ---------------------------------------------------------------------
CREATE TABLE users (
    id            SERIAL PRIMARY KEY,
    firebase_uid  VARCHAR(128) NOT NULL UNIQUE,
    nama          VARCHAR(100) NOT NULL,
    email         VARCHAR(150) NOT NULL UNIQUE CHECK (email = lower(email)),
    role          VARCHAR(10)  NOT NULL CHECK (role IN ('admin', 'polisi', 'ambulans', 'user')),
    unit_id       INT REFERENCES unit(id),
    aktif         BOOLEAN      NOT NULL DEFAULT true,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),

    -- Role harus cocok dengan domain email (saran aslab).
    -- Akun petugas dibuat admin; pendaftaran publik selalu menjadi 'user'.
    CONSTRAINT role_sesuai_email CHECK (
        (role = 'admin'    AND email LIKE '%@admin.sigap.id')    OR
        (role = 'polisi'   AND email LIKE '%@polisi.sigap.id')   OR
        (role = 'ambulans' AND email LIKE '%@ambulans.sigap.id') OR
        (role = 'user'     AND email NOT LIKE '%.sigap.id')
    ),
    -- Polisi dan ambulans wajib terhubung ke unit; admin dan user tidak.
    CONSTRAINT petugas_punya_unit CHECK (
        (role IN ('polisi', 'ambulans')) = (unit_id IS NOT NULL)
    )
);

-- ---------------------------------------------------------------------
-- 4. wilayah: gabungan kecamatan dan kelurahan Kota Malang
-- ---------------------------------------------------------------------
CREATE TABLE wilayah (
    id         SERIAL PRIMARY KEY,
    kecamatan  VARCHAR(20) NOT NULL
               CHECK (kecamatan IN ('Blimbing', 'Kedungkandang', 'Klojen', 'Lowokwaru', 'Sukun')),
    kelurahan  VARCHAR(50) NOT NULL,
    UNIQUE (kecamatan, kelurahan)
);

-- ---------------------------------------------------------------------
-- 5. jenis_kejadian: kategori kecelakaan
-- ---------------------------------------------------------------------
CREATE TABLE jenis_kejadian (
    id        SERIAL PRIMARY KEY,
    nama      VARCHAR(60) NOT NULL UNIQUE,
    prioritas SMALLINT    NOT NULL CHECK (prioritas BETWEEN 1 AND 3)  -- 1 = paling mendesak
);

-- ---------------------------------------------------------------------
-- 6. rumah_sakit: tujuan ambulans
-- ---------------------------------------------------------------------
CREATE TABLE rumah_sakit (
    id         SERIAL PRIMARY KEY,
    nama       VARCHAR(100) NOT NULL UNIQUE,
    alamat     VARCHAR(200),
    lat        NUMERIC(9,6) NOT NULL CHECK (lat BETWEEN -90 AND 90),
    lng        NUMERIC(9,6) NOT NULL CHECK (lng BETWEEN -180 AND 180),
    punya_igd  BOOLEAN      NOT NULL DEFAULT true
);

-- ---------------------------------------------------------------------
-- 8. insiden: kecelakaan yang sudah diverifikasi admin
--    (dibuat sebelum laporan_masuk karena direferensikan olehnya)
-- ---------------------------------------------------------------------
CREATE TABLE insiden (
    id                 SERIAL PRIMARY KEY,
    jenis_kejadian_id  INT          NOT NULL REFERENCES jenis_kejadian(id),
    wilayah_id         INT          NOT NULL REFERENCES wilayah(id),
    dibuat_oleh        INT          NOT NULL REFERENCES users(id),
    lat                NUMERIC(9,6) NOT NULL CHECK (lat BETWEEN -90 AND 90),
    lng                NUMERIC(9,6) NOT NULL CHECK (lng BETWEEN -180 AND 180),
    alamat             VARCHAR(200),
    waktu_kejadian     TIMESTAMPTZ  NOT NULL,
    jumlah_korban      SMALLINT     NOT NULL DEFAULT 0 CHECK (jumlah_korban >= 0),
    tingkat_keparahan  VARCHAR(6)   NOT NULL CHECK (tingkat_keparahan IN ('ringan', 'sedang', 'berat')),
    status             VARCHAR(10)  NOT NULL DEFAULT 'aktif'
                       CHECK (status IN ('aktif', 'ditangani', 'selesai')),
    created_at         TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------
-- 7. laporan_masuk: laporan mentah dari user (web) atau dari 112
-- ---------------------------------------------------------------------
CREATE TABLE laporan_masuk (
    id                 SERIAL PRIMARY KEY,
    pelapor_id         INT REFERENCES users(id),
    sumber             VARCHAR(10)  NOT NULL CHECK (sumber IN ('web', '112')),
    no_hp_pelapor      VARCHAR(20),
    lat                NUMERIC(9,6) NOT NULL CHECK (lat BETWEEN -90 AND 90),
    lng                NUMERIC(9,6) NOT NULL CHECK (lng BETWEEN -180 AND 180),
    deskripsi          TEXT         NOT NULL,
    -- Isian form warga (PRD bagian 9 no. 1). NULL = pelapor tidak yakin / tidak diisi.
    jenis_kejadian_id  INT REFERENCES jenis_kejadian(id),
    perkiraan_korban   SMALLINT CHECK (perkiraan_korban >= 0),
    foto_url           VARCHAR(300),
    waktu_masuk        TIMESTAMPTZ  NOT NULL DEFAULT now(),
    status             VARCHAR(13)  NOT NULL DEFAULT 'baru'
                       CHECK (status IN ('baru', 'terverifikasi', 'duplikat', 'ditolak')),
    insiden_id         INT REFERENCES insiden(id),
    diverifikasi_oleh  INT REFERENCES users(id),

    -- Laporan dari web wajib punya pelapor; laporan 112 diinput admin.
    CONSTRAINT laporan_web_punya_pelapor
        CHECK ((sumber = 'web') = (pelapor_id IS NOT NULL)),
    -- Laporan terverifikasi atau duplikat wajib terhubung ke insiden.
    CONSTRAINT laporan_terverifikasi_punya_insiden
        CHECK ((status IN ('terverifikasi', 'duplikat')) = (insiden_id IS NOT NULL)),
    -- Laporan yang sudah diproses wajib mencatat siapa yang memverifikasi.
    CONSTRAINT laporan_diproses_punya_verifikator
        CHECK ((status = 'baru') = (diverifikasi_oleh IS NULL))
);

-- ---------------------------------------------------------------------
-- 9. penugasan: unit yang dikirim ke sebuah insiden
-- ---------------------------------------------------------------------
CREATE TABLE penugasan (
    id                SERIAL PRIMARY KEY,
    insiden_id        INT         NOT NULL REFERENCES insiden(id),
    unit_id           INT         NOT NULL REFERENCES unit(id),
    rumah_sakit_id    INT REFERENCES rumah_sakit(id),
    ditugaskan_oleh   INT         NOT NULL REFERENCES users(id),
    status            VARCHAR(10) NOT NULL DEFAULT 'ditugaskan'
                      CHECK (status IN ('ditugaskan', 'berangkat', 'di_lokasi', 'selesai', 'dibatalkan')),
    waktu_ditugaskan  TIMESTAMPTZ NOT NULL DEFAULT now(),
    waktu_berangkat   TIMESTAMPTZ,
    waktu_tiba        TIMESTAMPTZ,
    waktu_selesai     TIMESTAMPTZ,

    -- Urutan waktu harus masuk akal.
    CHECK (waktu_berangkat IS NULL OR waktu_berangkat >= waktu_ditugaskan),
    CHECK (waktu_tiba      IS NULL OR waktu_tiba      >= waktu_berangkat),
    CHECK (waktu_selesai   IS NULL OR waktu_selesai   >= waktu_ditugaskan)
);

-- Satu unit hanya boleh punya SATU tugas aktif.
CREATE UNIQUE INDEX satu_tugas_aktif_per_unit
    ON penugasan (unit_id)
    WHERE status IN ('ditugaskan', 'berangkat', 'di_lokasi');

-- Unit yang sama tidak boleh ditugaskan dua kali ke insiden yang sama
-- (kecuali penugasan sebelumnya dibatalkan).
CREATE UNIQUE INDEX satu_unit_per_insiden
    ON penugasan (insiden_id, unit_id)
    WHERE status <> 'dibatalkan';

-- ---------------------------------------------------------------------
-- 10. riwayat_status_penugasan: jejak audit, diisi trigger (02_logic.sql)
-- ---------------------------------------------------------------------
CREATE TABLE riwayat_status_penugasan (
    id            SERIAL PRIMARY KEY,
    penugasan_id  INT         NOT NULL REFERENCES penugasan(id),
    status_lama   VARCHAR(10),                     -- NULL saat penugasan baru dibuat
    status_baru   VARCHAR(10) NOT NULL,
    diubah_oleh   INT REFERENCES users(id),
    waktu         TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------
-- 11. langganan_notifikasi: alamat Web Push per perangkat petugas
--     Satu petugas bisa punya beberapa perangkat (HP dan laptop).
--     Diisi saat petugas menekan "Izinkan notifikasi" di website.
-- ---------------------------------------------------------------------
CREATE TABLE langganan_notifikasi (
    id           SERIAL PRIMARY KEY,
    user_id      INT          NOT NULL REFERENCES users(id),
    endpoint     TEXT         NOT NULL UNIQUE,
    kunci_p256dh TEXT         NOT NULL,
    kunci_auth   TEXT         NOT NULL,
    perangkat    VARCHAR(100),                 -- contoh: "Chrome di Android"
    aktif        BOOLEAN      NOT NULL DEFAULT true,
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT now(),
    terakhir_berhasil TIMESTAMPTZ
);

-- ---------------------------------------------------------------------
-- 12. cctv: kamera lalu lintas Pemerintah Kota Malang
--     Sumber lokasi: portal resmi https://cctv.malangkota.go.id/sebaran-cctv
--     Hanya lokasi yang disimpan; video ditonton di portal resmi.
-- ---------------------------------------------------------------------
CREATE TABLE cctv (
    id         SERIAL PRIMARY KEY,
    nama       VARCHAR(120) NOT NULL,
    kecamatan  VARCHAR(20)  NOT NULL
               CHECK (kecamatan IN ('Blimbing', 'Kedungkandang', 'Klojen', 'Lowokwaru', 'Sukun')),
    lat        NUMERIC(9,6) NOT NULL CHECK (lat BETWEEN -90 AND 90),
    lng        NUMERIC(9,6) NOT NULL CHECK (lng BETWEEN -180 AND 180),
    aktif      BOOLEAN      NOT NULL DEFAULT true,
    -- satu titik satu kamera; data diimpor ulang tanpa menggandakan baris
    UNIQUE (lat, lng)
);

-- ---------------------------------------------------------------------
-- Index pendukung query yang sering dipakai
-- ---------------------------------------------------------------------
CREATE INDEX idx_unit_tersedia        ON unit (jenis) WHERE status = 'tersedia';
CREATE INDEX idx_laporan_baru         ON laporan_masuk (waktu_masuk) WHERE status = 'baru';
CREATE INDEX idx_laporan_insiden      ON laporan_masuk (insiden_id);
CREATE INDEX idx_insiden_wilayah      ON insiden (wilayah_id);
CREATE INDEX idx_insiden_waktu        ON insiden (waktu_kejadian);
CREATE INDEX idx_penugasan_insiden    ON penugasan (insiden_id);
CREATE INDEX idx_riwayat_penugasan    ON riwayat_status_penugasan (penugasan_id);
CREATE INDEX idx_langganan_user      ON langganan_notifikasi (user_id) WHERE aktif;
CREATE INDEX idx_cctv_aktif          ON cctv (kecamatan) WHERE aktif;
