-- =====================================================================
-- SIGAP Malang
-- File   : 04_uji.sql (skenario uji untuk demo dan laporan)
-- Setiap uji yang SEHARUSNYA GAGAL dibungkus DO-block, sehingga hasilnya
-- tampil sebagai NOTICE "OK, ditolak: ..." tanpa menghentikan skrip.
-- =====================================================================

\echo '--- 1. Unit ambulans terdekat dari lokasi insiden 4 ---'
SELECT * FROM cari_unit_terdekat(-7.957000, 112.638500, 'ambulans', 3);

\echo '--- 2. Unit polisi terdekat (POL-01 tidak muncul karena sedang bertugas) ---'
SELECT * FROM cari_unit_terdekat(-7.957000, 112.638500, 'polisi', 3);

\echo '--- 3. Rumah sakit ber-IGD terdekat ---'
SELECT * FROM cari_rs_terdekat(-7.957000, 112.638500, 2);

\echo '--- 4. Uji constraint dan trigger (semua harus DITOLAK) ---'
DO $$
BEGIN
    -- 4a. Unit yang sedang bertugas tidak boleh ditugaskan lagi
    BEGIN
        INSERT INTO penugasan (insiden_id, unit_id, ditugaskan_oleh) VALUES (1, 5, 1);
        RAISE NOTICE 'GAGAL: penugasan ganda lolos';
    EXCEPTION WHEN OTHERS THEN RAISE NOTICE 'OK, ditolak (4a): %', SQLERRM;
    END;

    -- 4b. Partial unique index menolak walaupun trigger dilewati
    --     (simulasi dua operator menugaskan unit yang sama bersamaan)
    BEGIN
        ALTER TABLE penugasan DISABLE TRIGGER validasi_penugasan_baru;
        INSERT INTO penugasan (insiden_id, unit_id, ditugaskan_oleh, status) VALUES (1, 5, 1, 'ditugaskan');
        RAISE NOTICE 'GAGAL: index tidak menolak';
    EXCEPTION WHEN unique_violation THEN RAISE NOTICE 'OK, ditolak (4b): %', SQLERRM;
    END;
    ALTER TABLE penugasan ENABLE TRIGGER validasi_penugasan_baru;

    -- 4c. Status tidak boleh melompat (ditugaskan -> selesai)
    BEGIN
        UPDATE penugasan SET status = 'selesai' WHERE id = 6;
        RAISE NOTICE 'GAGAL: status melompat';
    EXCEPTION WHEN OTHERS THEN RAISE NOTICE 'OK, ditolak (4c): %', SQLERRM;
    END;

    -- 4d. Pendaftar publik tidak bisa memakai email domain polisi
    BEGIN
        INSERT INTO users (firebase_uid, nama, email, role) VALUES ('x1', 'Penyusup', 'budi@polisi.sigap.id', 'user');
        RAISE NOTICE 'GAGAL: email polisi lolos sebagai user';
    EXCEPTION WHEN check_violation THEN RAISE NOTICE 'OK, ditolak (4d): %', SQLERRM;
    END;

    -- 4e. Role polisi dengan email gmail ditolak
    BEGIN
        INSERT INTO users (firebase_uid, nama, email, role, unit_id) VALUES ('x2', 'Palsu', 'budi@gmail.com', 'polisi', 7);
        RAISE NOTICE 'GAGAL: role polisi dengan gmail lolos';
    EXCEPTION WHEN check_violation THEN RAISE NOTICE 'OK, ditolak (4e): %', SQLERRM;
    END;

    -- 4f. Petugas polisi tidak boleh ditempatkan di unit ambulans
    BEGIN
        INSERT INTO users (firebase_uid, nama, email, role, unit_id) VALUES ('x3', 'Salah Unit', 'tono@polisi.sigap.id', 'polisi', 4);
        RAISE NOTICE 'GAGAL: polisi masuk unit ambulans';
    EXCEPTION WHEN OTHERS THEN RAISE NOTICE 'OK, ditolak (4f): %', SQLERRM;
    END;

    -- 4g. Rumah sakit tujuan tidak boleh diisi untuk unit polisi
    BEGIN
        UPDATE penugasan SET rumah_sakit_id = 1 WHERE id = 6;
        RAISE NOTICE 'GAGAL: RS untuk unit polisi lolos';
    EXCEPTION WHEN OTHERS THEN RAISE NOTICE 'OK, ditolak (4g): %', SQLERRM;
    END;

    -- 4h. Kecamatan di luar Kota Malang ditolak
    BEGIN
        INSERT INTO wilayah (kecamatan, kelurahan) VALUES ('Batu', 'Sisir');
        RAISE NOTICE 'GAGAL: kecamatan luar kota lolos';
    EXCEPTION WHEN check_violation THEN RAISE NOTICE 'OK, ditolak (4h): %', SQLERRM;
    END;

    -- 4i. Laporan terverifikasi tanpa insiden ditolak
    BEGIN
        UPDATE laporan_masuk SET status = 'terverifikasi', diverifikasi_oleh = 1 WHERE id = 6;
        RAISE NOTICE 'GAGAL: laporan terverifikasi tanpa insiden';
    EXCEPTION WHEN check_violation THEN RAISE NOTICE 'OK, ditolak (4i): %', SQLERRM;
    END;
END $$;

\echo '--- 5. Alur normal: POL-01 berangkat lalu tiba (trigger mengisi waktu & riwayat) ---'
BEGIN;
SET LOCAL app.user_id = '6';
UPDATE penugasan SET status = 'berangkat' WHERE id = 6;
UPDATE penugasan SET status = 'di_lokasi' WHERE id = 6;
COMMIT;
SELECT penugasan_id, status_lama, status_baru, diubah_oleh, waktu
FROM riwayat_status_penugasan WHERE penugasan_id = 6 ORDER BY id;

\echo '--- 6. Selesai: unit kembali tersedia otomatis ---'
BEGIN;
SET LOCAL app.user_id = '6';
UPDATE penugasan SET status = 'selesai' WHERE id = 6;
COMMIT;
SELECT kode_unit, status FROM unit WHERE id = 5;

\echo '--- 7. View waktu respons per penugasan ---'
SELECT penugasan_id, kecamatan, jenis_unit, kode_unit, menit_dispatch, menit_tempuh, menit_total
FROM v_waktu_respons ORDER BY penugasan_id;

\echo '--- 8. Ringkasan waktu respons per kecamatan ---'
SELECT * FROM v_ringkasan_waktu_respons ORDER BY kecamatan, jenis_unit;

\echo '--- 9. Titik rawan (data peta publik) ---'
SELECT kecamatan, kelurahan, jumlah_insiden, insiden_berat, jumlah_korban
FROM v_titik_rawan ORDER BY jumlah_insiden DESC, kelurahan;

\echo '--- 10. Ringkasan jumlah baris per tabel ---'
SELECT 'instansi' AS tabel, COUNT(*) FROM instansi UNION ALL
SELECT 'unit', COUNT(*) FROM unit UNION ALL
SELECT 'users', COUNT(*) FROM users UNION ALL
SELECT 'wilayah', COUNT(*) FROM wilayah UNION ALL
SELECT 'jenis_kejadian', COUNT(*) FROM jenis_kejadian UNION ALL
SELECT 'rumah_sakit', COUNT(*) FROM rumah_sakit UNION ALL
SELECT 'laporan_masuk', COUNT(*) FROM laporan_masuk UNION ALL
SELECT 'insiden', COUNT(*) FROM insiden UNION ALL
SELECT 'penugasan', COUNT(*) FROM penugasan UNION ALL
SELECT 'riwayat_status_penugasan', COUNT(*) FROM riwayat_status_penugasan UNION ALL
SELECT 'langganan_notifikasi', COUNT(*) FROM langganan_notifikasi UNION ALL
SELECT 'cctv', COUNT(*) FROM cctv;

\echo '--- 11. Perangkat yang dikirimi notifikasi saat AMB-PSC-02 ditugaskan ---'
SELECT u.nama, l.perangkat, l.endpoint
FROM langganan_notifikasi l
JOIN users u ON u.id = l.user_id
WHERE l.aktif AND u.unit_id = (SELECT id FROM unit WHERE kode_unit = 'AMB-PSC-02');

\echo '--- 12. Titik rawan dengan filter periode (fungsi titik_rawan) ---'
SELECT kecamatan, kelurahan, jumlah_insiden, insiden_berat, jenis_terbanyak, ruas_terbanyak
FROM titik_rawan('-infinity');
SELECT COUNT(*) AS kelurahan_30_hari FROM titik_rawan(now() - INTERVAL '30 days');
SELECT COUNT(*) AS kelurahan_masa_depan FROM titik_rawan(now() + INTERVAL '1 day');

\echo '--- 13. Jam paling rawan (fungsi jam_rawan) ---'
SELECT * FROM jam_rawan('-infinity');

\echo '--- 14. Kolom baru laporan_masuk (jenis_kejadian_id, perkiraan_korban) ---'
DO $$
BEGIN
    INSERT INTO laporan_masuk (pelapor_id, sumber, lat, lng, deskripsi, perkiraan_korban)
    VALUES (8, 'web', -7.95, 112.62, 'uji korban negatif', -1);
    RAISE EXCEPTION 'GAGAL: perkiraan_korban negatif diterima';
EXCEPTION WHEN check_violation THEN
    RAISE NOTICE 'OK, ditolak: perkiraan_korban negatif (%)', SQLERRM;
END $$;
DO $$
BEGIN
    INSERT INTO laporan_masuk (pelapor_id, sumber, lat, lng, deskripsi, jenis_kejadian_id)
    VALUES (8, 'web', -7.95, 112.62, 'uji jenis tidak ada', 999);
    RAISE EXCEPTION 'GAGAL: jenis_kejadian_id tidak dikenal diterima';
EXCEPTION WHEN foreign_key_violation THEN
    RAISE NOTICE 'OK, ditolak: jenis_kejadian_id tidak dikenal (%)', SQLERRM;
END $$;

\echo '--- 15. Petunjuk duplikat: insiden berjalan dalam radius 0,5 km (fungsi cari_insiden_dekat) ---'
-- Titik 60 m dari insiden 4 (Blimbing, status ditangani) -> insiden 4 muncul.
SELECT * FROM cari_insiden_dekat(-7.957500, 112.638600, 0.5);
-- Dekat insiden 2 (Kauman, sudah selesai) -> kosong, karena insiden selesai tidak dihitung.
SELECT COUNT(*) AS insiden_selesai_terhitung FROM cari_insiden_dekat(-7.976800, 112.633100, 0.5);

\echo '--- 16. Ringkasan waktu respons berperiode (fungsi ringkasan_waktu_respons) ---'
-- Sejak -infinity harus sama persis dengan view v_ringkasan_waktu_respons (selisih 0 baris).
SELECT COUNT(*) AS selisih_dengan_view FROM (
    (SELECT * FROM ringkasan_waktu_respons('-infinity') EXCEPT SELECT * FROM v_ringkasan_waktu_respons)
    UNION ALL
    (SELECT * FROM v_ringkasan_waktu_respons EXCEPT SELECT * FROM ringkasan_waktu_respons('-infinity'))
) d;
SELECT COUNT(*) AS baris_masa_depan FROM ringkasan_waktu_respons(now() + INTERVAL '1 day');

\echo '--- 17. Rekap per instansi (fungsi rekap_instansi) ---'
SELECT * FROM rekap_instansi('-infinity');
-- Jumlah penugasan semua instansi harus sama dengan isi tabel penugasan.
SELECT (SELECT SUM(jumlah_penugasan) FROM rekap_instansi('-infinity'))
     = (SELECT COUNT(*) FROM penugasan) AS jumlah_cocok;

\echo '--- 18. Insiden per minggu (fungsi insiden_per_minggu) ---'
SELECT COUNT(*) AS jumlah_minggu, SUM(jumlah_insiden) >= 1 AS ada_insiden,
       bool_and(EXTRACT(ISODOW FROM minggu_mulai) = 1) AS semua_mulai_senin
FROM insiden_per_minggu(8);

\echo '--- 19. Peta publik tidak membuka insiden berjalan atau titik persis ---'
-- Insiden yang belum selesai tidak boleh ikut terhitung.
SELECT (SELECT COALESCE(SUM(jumlah_insiden), 0) FROM titik_rawan('-infinity'))
     = (SELECT COUNT(*) FROM insiden WHERE status = 'selesai') AS hanya_insiden_selesai;
SELECT COUNT(*) AS koordinat_lebih_dari_3_desimal
FROM titik_rawan('-infinity')
WHERE lat_tengah <> ROUND(lat_tengah, 3) OR lng_tengah <> ROUND(lng_tengah, 3);
SELECT COUNT(*) AS ruas_dari_satu_insiden
FROM titik_rawan('-infinity') WHERE jumlah_insiden = 1 AND ruas_terbanyak IS NOT NULL;

\echo '--- 20. Insiden selesai tidak bisa ditugaskan ---'
DO $$
BEGIN
    INSERT INTO penugasan (insiden_id, unit_id, ditugaskan_oleh)
    VALUES ((SELECT id FROM insiden WHERE status = 'selesai' LIMIT 1),
            (SELECT id FROM unit WHERE status = 'tersedia' LIMIT 1), 1);
    RAISE EXCEPTION 'GAGAL: insiden selesai menerima penugasan';
EXCEPTION WHEN raise_exception THEN
    IF SQLERRM LIKE 'GAGAL%' THEN RAISE; END IF;
    RAISE NOTICE 'OK, ditolak: %', SQLERRM;
END $$;

\echo '--- 21. CCTV terdekat dari insiden 4 dalam radius 1 km (fungsi cari_cctv_terdekat) ---'
SELECT * FROM cari_cctv_terdekat(-7.957000, 112.638500, 1, 5);
-- Hasil harus urut dari yang terdekat dan tidak ada yang melewati radius.
SELECT bool_and(jarak_km <= 1) AS semua_dalam_radius,
       COUNT(*) = 5 AS lima_kamera
FROM cari_cctv_terdekat(-7.957000, 112.638500, 1, 5);
-- Kamera nonaktif tidak disarankan.
BEGIN;
UPDATE cctv SET aktif = false
WHERE id = (SELECT cctv_id FROM cari_cctv_terdekat(-7.957000, 112.638500, 1, 1));
SELECT COUNT(*) AS nonaktif_ikut_muncul
FROM cari_cctv_terdekat(-7.957000, 112.638500, 1, 5) t
JOIN cctv c ON c.id = t.cctv_id WHERE NOT c.aktif;
ROLLBACK;

\echo '--- 22. Constraint cctv (semua harus DITOLAK) ---'
DO $$
BEGIN
    -- 22a. Kecamatan di luar Kota Malang
    BEGIN
        INSERT INTO cctv (nama, kecamatan, lat, lng) VALUES ('Uji', 'Batu', -7.870000, 112.520000);
        RAISE NOTICE 'GAGAL: kecamatan luar kota lolos';
    EXCEPTION WHEN OTHERS THEN RAISE NOTICE 'OK, ditolak (22a): %', SQLERRM;
    END;
    -- 22b. Dua kamera di titik yang sama
    BEGIN
        INSERT INTO cctv (nama, kecamatan, lat, lng)
        SELECT 'Uji ganda', kecamatan, lat, lng FROM cctv LIMIT 1;
        RAISE NOTICE 'GAGAL: titik ganda lolos';
    EXCEPTION WHEN OTHERS THEN RAISE NOTICE 'OK, ditolak (22b): %', SQLERRM;
    END;
    -- 22c. Lintang di luar rentang
    BEGIN
        INSERT INTO cctv (nama, kecamatan, lat, lng) VALUES ('Uji', 'Klojen', -95, 112.630000);
        RAISE NOTICE 'GAGAL: lintang tidak valid lolos';
    EXCEPTION WHEN OTHERS THEN RAISE NOTICE 'OK, ditolak (22c): %', SQLERRM;
    END;
END $$;
