-- =====================================================================
-- SIGAP Malang
-- File   : 02_logic.sql (fungsi, trigger, view)
-- Jalankan setelah 01_schema.sql
--
-- Catatan "siapa yang mengubah":
-- Aplikasi menjalankan  SET LOCAL app.user_id = '<id users>'  di awal setiap
-- transaksi. Trigger membaca nilai ini untuk mengisi kolom diubah_oleh.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Helper: id pengguna yang sedang bertransaksi (NULL jika tidak diset)
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION app_user_id() RETURNS INT
LANGUAGE sql STABLE AS $$
    SELECT NULLIF(current_setting('app.user_id', true), '')::INT;
$$;

-- ---------------------------------------------------------------------
-- Helper: jarak dua titik dalam km (rumus haversine, jari-jari bumi 6371 km)
-- Catatan: ini jarak garis lurus, bukan jarak tempuh jalan.
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION jarak_km(lat1 NUMERIC, lng1 NUMERIC, lat2 NUMERIC, lng2 NUMERIC)
RETURNS NUMERIC
LANGUAGE sql IMMUTABLE AS $$
    SELECT ROUND((
        6371 * 2 * ASIN(SQRT(
            POWER(SIN(RADIANS(lat2 - lat1) / 2), 2) +
            COS(RADIANS(lat1)) * COS(RADIANS(lat2)) *
            POWER(SIN(RADIANS(lng2 - lng1) / 2), 2)
        ))
    )::NUMERIC, 2);
$$;

-- ---------------------------------------------------------------------
-- Query unit terdekat yang tersedia
-- Contoh: SELECT * FROM cari_unit_terdekat(-7.9666, 112.6326, 'ambulans', 3);
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION cari_unit_terdekat(
    p_lat NUMERIC, p_lng NUMERIC, p_jenis VARCHAR, p_limit INT DEFAULT 3
)
RETURNS TABLE (unit_id INT, kode_unit VARCHAR, instansi VARCHAR, jarak_km NUMERIC,
               lokasi_diperbarui_at TIMESTAMPTZ)
LANGUAGE sql STABLE AS $$
    SELECT u.id, u.kode_unit, i.nama,
           jarak_km(p_lat, p_lng, u.lat, u.lng) AS jarak,
           u.lokasi_diperbarui_at
    FROM unit u
    JOIN instansi i ON i.id = u.instansi_id
    WHERE u.status = 'tersedia'
      AND u.jenis  = p_jenis
      AND u.lat IS NOT NULL
    ORDER BY jarak
    LIMIT p_limit;
$$;

-- ---------------------------------------------------------------------
-- CCTV aktif terdekat dari lokasi insiden, dalam radius tertentu (km)
-- Contoh: SELECT * FROM cari_cctv_terdekat(-7.957000, 112.638500, 1, 5);
-- ---------------------------------------------------------------------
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

-- ---------------------------------------------------------------------
-- Rumah sakit ber-IGD terdekat dari lokasi insiden
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION cari_rs_terdekat(p_lat NUMERIC, p_lng NUMERIC, p_limit INT DEFAULT 3)
RETURNS TABLE (rumah_sakit_id INT, nama VARCHAR, jarak_km NUMERIC)
LANGUAGE sql STABLE AS $$
    SELECT r.id, r.nama, jarak_km(p_lat, p_lng, r.lat, r.lng) AS jarak
    FROM rumah_sakit r
    WHERE r.punya_igd
    ORDER BY jarak
    LIMIT p_limit;
$$;

-- ---------------------------------------------------------------------
-- Insiden yang masih berjalan di dekat sebuah titik (petunjuk duplikat
-- untuk admin saat memverifikasi laporan). Status 'aktif' atau 'ditangani'.
-- Contoh: SELECT * FROM cari_insiden_dekat(-7.9450, 112.6153, 0.5);
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION cari_insiden_dekat(
    p_lat NUMERIC, p_lng NUMERIC, p_radius_km NUMERIC DEFAULT 0.5
)
RETURNS TABLE (insiden_id INT, jenis_kejadian VARCHAR, alamat VARCHAR,
               status VARCHAR, jarak_km NUMERIC)
LANGUAGE sql STABLE AS $$
    SELECT ins.id, jk.nama, ins.alamat, ins.status,
           jarak_km(p_lat, p_lng, ins.lat, ins.lng) AS jarak
    FROM insiden ins
    JOIN jenis_kejadian jk ON jk.id = ins.jenis_kejadian_id
    WHERE ins.status IN ('aktif', 'ditangani')
      AND jarak_km(p_lat, p_lng, ins.lat, ins.lng) <= p_radius_km
    ORDER BY jarak, ins.id;
$$;

-- =====================================================================
-- TRIGGER
-- =====================================================================

-- ---------------------------------------------------------------------
-- T1. Jenis unit harus sesuai jenis instansi (ambulans <-> medis)
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION trg_cek_unit_instansi() RETURNS TRIGGER
LANGUAGE plpgsql AS $$
DECLARE v_jenis_instansi VARCHAR;
BEGIN
    SELECT jenis INTO v_jenis_instansi FROM instansi WHERE id = NEW.instansi_id;
    IF (NEW.jenis = 'ambulans' AND v_jenis_instansi <> 'medis')
       OR (NEW.jenis = 'polisi' AND v_jenis_instansi <> 'polisi') THEN
        RAISE EXCEPTION 'Unit % berjenis % tidak boleh dimiliki instansi berjenis %',
            NEW.kode_unit, NEW.jenis, v_jenis_instansi;
    END IF;
    RETURN NEW;
END $$;

CREATE TRIGGER cek_unit_instansi
BEFORE INSERT OR UPDATE OF jenis, instansi_id ON unit
FOR EACH ROW EXECUTE FUNCTION trg_cek_unit_instansi();

-- ---------------------------------------------------------------------
-- T2. Petugas polisi hanya boleh di unit polisi, ambulans di unit ambulans
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION trg_cek_unit_petugas() RETURNS TRIGGER
LANGUAGE plpgsql AS $$
DECLARE v_jenis_unit VARCHAR;
BEGIN
    IF NEW.unit_id IS NOT NULL THEN
        SELECT jenis INTO v_jenis_unit FROM unit WHERE id = NEW.unit_id;
        IF v_jenis_unit <> NEW.role THEN
            RAISE EXCEPTION 'Pengguna ber-role % tidak boleh ditempatkan di unit %',
                NEW.role, v_jenis_unit;
        END IF;
    END IF;
    RETURN NEW;
END $$;

CREATE TRIGGER cek_unit_petugas
BEFORE INSERT OR UPDATE OF role, unit_id ON users
FOR EACH ROW EXECUTE FUNCTION trg_cek_unit_petugas();

-- ---------------------------------------------------------------------
-- T3. Validasi penugasan baru
--     - insiden dikunci lebih dulu (FOR NO KEY UPDATE) agar tidak ditutup admin
--       lain di tengah penugasan; urutan insiden lalu unit mencegah deadlock
--     - unit harus berstatus 'tersedia' (baris unit dikunci: FOR UPDATE)
--     - insiden belum selesai
--     - rumah sakit hanya untuk unit ambulans
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION trg_validasi_penugasan_baru() RETURNS TRIGGER
LANGUAGE plpgsql AS $$
DECLARE
    v_unit    unit%ROWTYPE;
    v_insiden VARCHAR;
BEGIN
    SELECT status INTO v_insiden FROM insiden WHERE id = NEW.insiden_id FOR NO KEY UPDATE;
    SELECT * INTO v_unit FROM unit WHERE id = NEW.unit_id FOR UPDATE;
    IF v_unit.status <> 'tersedia' THEN
        RAISE EXCEPTION 'Unit % tidak tersedia (status: %)', v_unit.kode_unit, v_unit.status;
    END IF;

    IF v_insiden = 'selesai' THEN
        RAISE EXCEPTION 'Insiden % sudah selesai, tidak bisa menambah penugasan', NEW.insiden_id;
    END IF;

    IF NEW.rumah_sakit_id IS NOT NULL AND v_unit.jenis <> 'ambulans' THEN
        RAISE EXCEPTION 'Rumah sakit tujuan hanya untuk unit ambulans';
    END IF;

    NEW.status := 'ditugaskan';
    RETURN NEW;
END $$;

CREATE TRIGGER validasi_penugasan_baru
BEFORE INSERT ON penugasan
FOR EACH ROW EXECUTE FUNCTION trg_validasi_penugasan_baru();

-- ---------------------------------------------------------------------
-- T4. Validasi perubahan status penugasan
--     Status hanya boleh maju:
--       ditugaskan -> berangkat -> di_lokasi -> selesai
--       ditugaskan / berangkat / di_lokasi -> dibatalkan
--     Waktu terisi otomatis jika aplikasi tidak mengirimkannya.
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION trg_validasi_status_penugasan() RETURNS TRIGGER
LANGUAGE plpgsql AS $$
DECLARE v_jenis_unit VARCHAR;
BEGIN
    IF NEW.status IS DISTINCT FROM OLD.status THEN
        IF NOT (
            (OLD.status = 'ditugaskan' AND NEW.status IN ('berangkat', 'dibatalkan')) OR
            (OLD.status = 'berangkat'  AND NEW.status IN ('di_lokasi', 'dibatalkan')) OR
            (OLD.status = 'di_lokasi'  AND NEW.status IN ('selesai',   'dibatalkan'))
        ) THEN
            RAISE EXCEPTION 'Perubahan status % -> % tidak diizinkan', OLD.status, NEW.status;
        END IF;

        IF NEW.status = 'berangkat' THEN
            NEW.waktu_berangkat := COALESCE(NEW.waktu_berangkat, now());
        ELSIF NEW.status = 'di_lokasi' THEN
            NEW.waktu_tiba := COALESCE(NEW.waktu_tiba, now());
        ELSIF NEW.status IN ('selesai', 'dibatalkan') THEN
            NEW.waktu_selesai := COALESCE(NEW.waktu_selesai, now());
        END IF;
    END IF;

    IF NEW.rumah_sakit_id IS NOT NULL THEN
        SELECT jenis INTO v_jenis_unit FROM unit WHERE id = NEW.unit_id;
        IF v_jenis_unit <> 'ambulans' THEN
            RAISE EXCEPTION 'Rumah sakit tujuan hanya untuk unit ambulans';
        END IF;
    END IF;

    RETURN NEW;
END $$;

CREATE TRIGGER validasi_status_penugasan
BEFORE UPDATE ON penugasan
FOR EACH ROW EXECUTE FUNCTION trg_validasi_status_penugasan();

-- ---------------------------------------------------------------------
-- T5. Setelah penugasan dibuat atau statusnya berubah:
--     - catat ke riwayat_status_penugasan
--     - ubah status unit (bertugas / tersedia)
--     - insiden 'aktif' menjadi 'ditangani'
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION trg_setelah_status_penugasan() RETURNS TRIGGER
LANGUAGE plpgsql AS $$
BEGIN
    IF TG_OP = 'UPDATE' AND NEW.status IS NOT DISTINCT FROM OLD.status THEN
        RETURN NEW;
    END IF;

    INSERT INTO riwayat_status_penugasan (penugasan_id, status_lama, status_baru, diubah_oleh, waktu)
    VALUES (
        NEW.id,
        CASE WHEN TG_OP = 'UPDATE' THEN OLD.status END,
        NEW.status,
        COALESCE(app_user_id(), CASE WHEN TG_OP = 'INSERT' THEN NEW.ditugaskan_oleh END),
        CASE NEW.status
            WHEN 'ditugaskan' THEN NEW.waktu_ditugaskan
            WHEN 'berangkat'  THEN NEW.waktu_berangkat
            WHEN 'di_lokasi'  THEN NEW.waktu_tiba
            ELSE NEW.waktu_selesai
        END
    );

    IF TG_OP = 'INSERT' THEN
        UPDATE unit SET status = 'bertugas' WHERE id = NEW.unit_id;
        UPDATE insiden SET status = 'ditangani' WHERE id = NEW.insiden_id AND status = 'aktif';
    ELSIF NEW.status IN ('selesai', 'dibatalkan') THEN
        UPDATE unit SET status = 'tersedia' WHERE id = NEW.unit_id AND status = 'bertugas';
    END IF;

    RETURN NEW;
END $$;

CREATE TRIGGER setelah_status_penugasan
AFTER INSERT OR UPDATE OF status ON penugasan
FOR EACH ROW EXECUTE FUNCTION trg_setelah_status_penugasan();

-- =====================================================================
-- VIEW
-- =====================================================================

-- ---------------------------------------------------------------------
-- V1. Waktu respons per penugasan (hanya yang unitnya sudah tiba)
--     menit_dispatch : laporan pertama masuk -> unit ditugaskan
--     menit_tempuh   : unit ditugaskan       -> unit tiba di lokasi
--     menit_total    : laporan pertama masuk -> unit tiba di lokasi
-- ---------------------------------------------------------------------
CREATE OR REPLACE VIEW v_waktu_respons AS
WITH laporan_pertama AS (
    SELECT insiden_id, MIN(waktu_masuk) AS waktu_lapor
    FROM laporan_masuk
    WHERE insiden_id IS NOT NULL
    GROUP BY insiden_id
)
SELECT
    p.id                 AS penugasan_id,
    p.insiden_id,
    w.kecamatan,
    w.kelurahan,
    u.jenis              AS jenis_unit,
    u.kode_unit,
    i.nama               AS instansi,
    COALESCE(lp.waktu_lapor, ins.waktu_kejadian) AS waktu_lapor,
    p.waktu_ditugaskan,
    p.waktu_tiba,
    ROUND(EXTRACT(EPOCH FROM p.waktu_ditugaskan - COALESCE(lp.waktu_lapor, ins.waktu_kejadian)) / 60, 1) AS menit_dispatch,
    ROUND(EXTRACT(EPOCH FROM p.waktu_tiba - p.waktu_ditugaskan) / 60, 1)                                 AS menit_tempuh,
    ROUND(EXTRACT(EPOCH FROM p.waktu_tiba - COALESCE(lp.waktu_lapor, ins.waktu_kejadian)) / 60, 1)       AS menit_total
FROM penugasan p
JOIN insiden  ins ON ins.id = p.insiden_id
JOIN wilayah  w   ON w.id   = ins.wilayah_id
JOIN unit     u   ON u.id   = p.unit_id
JOIN instansi i   ON i.id   = u.instansi_id
LEFT JOIN laporan_pertama lp ON lp.insiden_id = p.insiden_id
WHERE p.waktu_tiba IS NOT NULL;

-- ---------------------------------------------------------------------
-- V2. Ringkasan waktu respons per kecamatan dan jenis unit
-- ---------------------------------------------------------------------
CREATE OR REPLACE VIEW v_ringkasan_waktu_respons AS
SELECT
    kecamatan,
    jenis_unit,
    COUNT(*)                                                         AS jumlah_penugasan,
    ROUND(AVG(menit_total), 1)                                       AS rata_rata_menit,
    ROUND(PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY menit_total)::NUMERIC, 1) AS median_menit,
    MAX(menit_total)                                                 AS terlama_menit
FROM v_waktu_respons
GROUP BY kecamatan, jenis_unit;

-- ---------------------------------------------------------------------
-- V3. Titik rawan: jumlah insiden per kelurahan (sumber data peta publik)
--     Tidak memuat data pelapor.
-- ---------------------------------------------------------------------
CREATE OR REPLACE VIEW v_titik_rawan AS
SELECT
    w.id   AS wilayah_id,
    w.kecamatan,
    w.kelurahan,
    COUNT(ins.id)                                              AS jumlah_insiden,
    COUNT(ins.id) FILTER (WHERE ins.tingkat_keparahan = 'berat') AS insiden_berat,
    COALESCE(SUM(ins.jumlah_korban), 0)                        AS jumlah_korban,
    ROUND(AVG(ins.lat), 6)                                     AS lat_tengah,
    ROUND(AVG(ins.lng), 6)                                     AS lng_tengah,
    MAX(ins.waktu_kejadian)                                    AS kejadian_terakhir
FROM wilayah w
JOIN insiden ins ON ins.wilayah_id = w.id
GROUP BY w.id, w.kecamatan, w.kelurahan;

-- ---------------------------------------------------------------------
-- F4. Titik rawan dengan filter periode (peta publik: 30 hari / 12 bulan)
--     Dipakai peta publik, jadi hanya insiden 'selesai' yang dihitung, koordinat
--     dibulatkan 3 desimal (sekitar 100 m), dan nama ruas hanya ditampilkan jika
--     muncul pada minimal dua insiden (tidak menunjuk satu kejadian).
--     Contoh: SELECT * FROM titik_rawan(now() - INTERVAL '30 days');
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION titik_rawan(p_sejak TIMESTAMPTZ)
RETURNS TABLE (
    wilayah_id        INT,
    kecamatan         VARCHAR,
    kelurahan         VARCHAR,
    jumlah_insiden    BIGINT,
    insiden_berat     BIGINT,
    jumlah_korban     BIGINT,
    lat_tengah        NUMERIC,
    lng_tengah        NUMERIC,
    jenis_terbanyak   VARCHAR,
    ruas_terbanyak    VARCHAR,
    kejadian_terakhir TIMESTAMPTZ
)
LANGUAGE sql STABLE AS $$
    SELECT
        w.id,
        w.kecamatan,
        w.kelurahan,
        COUNT(ins.id),
        COUNT(ins.id) FILTER (WHERE ins.tingkat_keparahan = 'berat'),
        COALESCE(SUM(ins.jumlah_korban), 0),
        ROUND(AVG(ins.lat), 3),
        ROUND(AVG(ins.lng), 3),
        MODE() WITHIN GROUP (ORDER BY jk.nama),
        (SELECT x.alamat
           FROM insiden x
          WHERE x.wilayah_id = w.id AND x.status = 'selesai'
            AND x.waktu_kejadian >= p_sejak AND x.alamat IS NOT NULL
          GROUP BY x.alamat
         HAVING COUNT(*) >= 2
          ORDER BY COUNT(*) DESC, x.alamat
          LIMIT 1),
        MAX(ins.waktu_kejadian)
    FROM wilayah w
    JOIN insiden ins        ON ins.wilayah_id = w.id
    JOIN jenis_kejadian jk  ON jk.id = ins.jenis_kejadian_id
    WHERE ins.waktu_kejadian >= p_sejak
      AND ins.status = 'selesai'
    GROUP BY w.id, w.kecamatan, w.kelurahan
    ORDER BY COUNT(ins.id) DESC, w.kelurahan;
$$;

-- ---------------------------------------------------------------------
-- F5. Rentang 2 jam (WIB) dengan insiden terbanyak sejak p_sejak
--     Contoh: SELECT * FROM jam_rawan(now() - INTERVAL '12 months');
--     Hasil kosong jika belum ada insiden pada periode itu.
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION jam_rawan(p_sejak TIMESTAMPTZ)
RETURNS TABLE (jam_mulai INT, jam_selesai INT, jumlah_insiden BIGINT)
LANGUAGE sql STABLE AS $$
    SELECT
        blok * 2,
        blok * 2 + 2,
        COUNT(*)
    FROM (
        SELECT (EXTRACT(HOUR FROM waktu_kejadian AT TIME ZONE 'Asia/Jakarta')::INT / 2) AS blok
        FROM insiden
        WHERE waktu_kejadian >= p_sejak
          AND status = 'selesai'
    ) t
    GROUP BY blok
    ORDER BY COUNT(*) DESC, blok
    LIMIT 1;
$$;

-- ---------------------------------------------------------------------
-- V4. Penugasan aktif (dashboard admin, polisi, ambulans)
-- ---------------------------------------------------------------------
CREATE OR REPLACE VIEW v_penugasan_aktif AS
SELECT
    p.id AS penugasan_id,
    p.status,
    p.waktu_ditugaskan,
    u.kode_unit,
    u.jenis AS jenis_unit,
    ins.id  AS insiden_id,
    jk.nama AS jenis_kejadian,
    ins.tingkat_keparahan,
    ins.alamat,
    ins.lat,
    ins.lng,
    rs.nama AS rumah_sakit_tujuan
FROM penugasan p
JOIN unit u           ON u.id   = p.unit_id
JOIN insiden ins      ON ins.id = p.insiden_id
JOIN jenis_kejadian jk ON jk.id = ins.jenis_kejadian_id
LEFT JOIN rumah_sakit rs ON rs.id = p.rumah_sakit_id
WHERE p.status IN ('ditugaskan', 'berangkat', 'di_lokasi');

-- =====================================================================
-- FUNGSI LAPORAN (halaman /admin/laporan, dengan filter periode)
-- =====================================================================

-- ---------------------------------------------------------------------
-- F6. Seperti v_ringkasan_waktu_respons, hanya penugasan sejak p_sejak
--     Contoh: SELECT * FROM ringkasan_waktu_respons(now() - INTERVAL '30 days');
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION ringkasan_waktu_respons(p_sejak TIMESTAMPTZ)
RETURNS TABLE (
    kecamatan         VARCHAR,
    jenis_unit        VARCHAR,
    jumlah_penugasan  BIGINT,
    rata_rata_menit   NUMERIC,
    median_menit      NUMERIC,
    terlama_menit     NUMERIC
)
LANGUAGE sql STABLE AS $$
    SELECT v.kecamatan,
           v.jenis_unit,
           COUNT(*),
           ROUND(AVG(v.menit_total), 1),
           ROUND(PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY v.menit_total)::NUMERIC, 1),
           MAX(v.menit_total)
    FROM v_waktu_respons v
    WHERE v.waktu_ditugaskan >= p_sejak
    GROUP BY v.kecamatan, v.jenis_unit
    ORDER BY v.kecamatan, v.jenis_unit;
$$;

-- ---------------------------------------------------------------------
-- F7. Rekap penugasan per instansi sejak p_sejak. Instansi tanpa
--     penugasan tetap muncul dengan jumlah 0.
--     Median dan terlama hanya dari penugasan yang unitnya sudah tiba.
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION rekap_instansi(p_sejak TIMESTAMPTZ)
RETURNS TABLE (
    instansi           VARCHAR,
    jumlah_penugasan   BIGINT,
    median_menit       NUMERIC,
    terlama_menit      NUMERIC,
    jumlah_dibatalkan  BIGINT
)
LANGUAGE sql STABLE AS $$
    SELECT i.nama,
           COUNT(p.id),
           ROUND(PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY v.menit_total)::NUMERIC, 1),
           MAX(v.menit_total),
           COUNT(p.id) FILTER (WHERE p.status = 'dibatalkan')
    FROM instansi i
    LEFT JOIN unit u            ON u.instansi_id = i.id
    LEFT JOIN penugasan p       ON p.unit_id = u.id AND p.waktu_ditugaskan >= p_sejak
    LEFT JOIN v_waktu_respons v ON v.penugasan_id = p.id
    GROUP BY i.id, i.nama
    ORDER BY COUNT(p.id) DESC, i.nama;
$$;

-- ---------------------------------------------------------------------
-- F8. Jumlah insiden per minggu (Senin-Minggu, WIB) untuk p_minggu minggu
--     terakhir termasuk minggu berjalan. Minggu kosong muncul sebagai 0.
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION insiden_per_minggu(p_minggu INT DEFAULT 8)
RETURNS TABLE (minggu_mulai DATE, jumlah_insiden BIGINT)
LANGUAGE sql STABLE AS $$
    WITH minggu AS (
        SELECT generate_series(
                   date_trunc('week', now() AT TIME ZONE 'Asia/Jakarta') - make_interval(weeks => p_minggu - 1),
                   date_trunc('week', now() AT TIME ZONE 'Asia/Jakarta'),
                   INTERVAL '1 week') AS mulai
    )
    SELECT m.mulai::DATE, COUNT(ins.id)
    FROM minggu m
    LEFT JOIN insiden ins
           ON date_trunc('week', ins.waktu_kejadian AT TIME ZONE 'Asia/Jakarta') = m.mulai
    GROUP BY m.mulai
    ORDER BY m.mulai;
$$;
