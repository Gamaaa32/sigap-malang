-- =====================================================================
-- SIGAP Malang
-- Migrasi: tabel cctv dan fungsi cari_cctv_terdekat untuk database yang
-- sudah berisi data (lokal atau Neon). Isinya sama dengan bagian cctv di
-- 01_schema.sql dan 02_logic.sql, ditulis agar aman dijalankan ulang.
-- Jalankan: npm run db:migrasi -- db/migrasi/2026-12-01_cctv.sql
-- =====================================================================

BEGIN;

CREATE TABLE IF NOT EXISTS cctv (
    id         SERIAL PRIMARY KEY,
    nama       VARCHAR(120) NOT NULL,
    kecamatan  VARCHAR(20)  NOT NULL
               CHECK (kecamatan IN ('Blimbing', 'Kedungkandang', 'Klojen', 'Lowokwaru', 'Sukun')),
    lat        NUMERIC(9,6) NOT NULL CHECK (lat BETWEEN -90 AND 90),
    lng        NUMERIC(9,6) NOT NULL CHECK (lng BETWEEN -180 AND 180),
    aktif      BOOLEAN      NOT NULL DEFAULT true,
    UNIQUE (lat, lng)
);

CREATE INDEX IF NOT EXISTS idx_cctv_aktif ON cctv (kecamatan) WHERE aktif;

CREATE OR REPLACE FUNCTION cari_cctv_terdekat(
    p_lat NUMERIC, p_lng NUMERIC, p_radius_km NUMERIC DEFAULT 1, p_limit INT DEFAULT 5
)
RETURNS TABLE (cctv_id INT, nama VARCHAR, kecamatan VARCHAR, lat NUMERIC, lng NUMERIC, jarak_km NUMERIC)
LANGUAGE sql STABLE AS $$
    SELECT c.id, c.nama, c.kecamatan, c.lat, c.lng, jarak_km(p_lat, p_lng, c.lat, c.lng) AS jarak
    FROM cctv c
    WHERE c.aktif
      AND jarak_km(p_lat, p_lng, c.lat, c.lng) <= p_radius_km
    ORDER BY jarak, c.id
    LIMIT p_limit;
$$;

\ir ../05_data_cctv.sql

COMMIT;
