import "server-only";
import { query } from "@/lib/db";

export type StatusPenugasan = "ditugaskan" | "berangkat" | "di_lokasi" | "selesai" | "dibatalkan";

export type UnitPetugas = {
  id: number;
  kode_unit: string;
  jenis: "ambulans" | "polisi";
  status: "tersedia" | "bertugas" | "nonaktif";
  instansi: string;
  lat: number | null;
  lng: number | null;
  lokasi_diperbarui_at: Date | null;
};

export async function ambilUnit(unitId: number): Promise<UnitPetugas | null> {
  const [u] = await query<UnitPetugas>(
    `SELECT u.id, u.kode_unit, u.jenis, u.status, i.nama AS instansi,
            u.lat::float8 AS lat, u.lng::float8 AS lng, u.lokasi_diperbarui_at
       FROM unit u JOIN instansi i ON i.id = u.instansi_id
      WHERE u.id = $1`,
    [unitId],
  );
  return u ?? null;
}

export type TugasAktif = {
  penugasan_id: number;
  status: "ditugaskan" | "berangkat" | "di_lokasi";
  waktu_ditugaskan: Date;
  waktu_berangkat: Date | null;
  waktu_tiba: Date | null;
  rumah_sakit_id: number | null;
  rumah_sakit: string | null;
  insiden_id: number;
  kode_insiden: string;
  jenis_kejadian: string;
  tingkat_keparahan: "ringan" | "sedang" | "berat";
  jumlah_korban: number;
  alamat: string | null;
  kelurahan: string;
  kecamatan: string;
  lat: number;
  lng: number;
  /** Jarak garis lurus unit → insiden (jarak_km), null jika lokasi unit belum pernah terkirim. */
  jarak_km: number | null;
  keterangan: string | null;
  pasangan: { kode_unit: string; jenis: "ambulans" | "polisi"; status: string; petugas: string | null }[];
};

/** Penugasan unit yang sedang berjalan (paling banyak satu, dijaga index satu_tugas_aktif_per_unit). */
export async function ambilTugasAktif(unitId: number): Promise<TugasAktif | null> {
  const [t] = await query<TugasAktif>(
    `SELECT p.id AS penugasan_id, p.status, p.waktu_ditugaskan, p.waktu_berangkat, p.waktu_tiba,
            p.rumah_sakit_id, rs.nama AS rumah_sakit,
            ins.id AS insiden_id, 'INS-' || lpad(ins.id::text, 4, '0') AS kode_insiden,
            jk.nama AS jenis_kejadian, ins.tingkat_keparahan, ins.jumlah_korban, ins.alamat,
            w.kelurahan, w.kecamatan,
            ins.lat::float8 AS lat, ins.lng::float8 AS lng,
            CASE WHEN u.lat IS NULL THEN NULL
                 ELSE jarak_km(u.lat, u.lng, ins.lat, ins.lng)::float8 END AS jarak_km,
            (SELECT lm.deskripsi FROM laporan_masuk lm
              WHERE lm.insiden_id = ins.id AND lm.status = 'terverifikasi'
              ORDER BY lm.waktu_masuk LIMIT 1) AS keterangan,
            COALESCE((
              SELECT json_agg(json_build_object(
                       'kode_unit', u2.kode_unit, 'jenis', u2.jenis, 'status', p2.status,
                       'petugas', (SELECT string_agg(us.nama, ', ' ORDER BY us.nama)
                                     FROM users us WHERE us.unit_id = u2.id AND us.aktif))
                     ORDER BY u2.kode_unit)
                FROM penugasan p2 JOIN unit u2 ON u2.id = p2.unit_id
               WHERE p2.insiden_id = ins.id AND p2.id <> p.id
                 AND p2.status IN ('ditugaskan', 'berangkat', 'di_lokasi')
            ), '[]'::json) AS pasangan
       FROM penugasan p
       JOIN unit u            ON u.id = p.unit_id
       JOIN insiden ins       ON ins.id = p.insiden_id
       JOIN jenis_kejadian jk ON jk.id = ins.jenis_kejadian_id
       JOIN wilayah w         ON w.id = ins.wilayah_id
       LEFT JOIN rumah_sakit rs ON rs.id = p.rumah_sakit_id
      WHERE p.unit_id = $1
        AND p.status IN ('ditugaskan', 'berangkat', 'di_lokasi')`,
    [unitId],
  );
  return t ?? null;
}

export type PilihanRs = { rumah_sakit_id: number; nama: string; jarak_km: number };

/** RS ber-IGD terdekat dari lokasi insiden (cari_rs_terdekat). */
export async function ambilRsTerdekat(lat: number, lng: number): Promise<PilihanRs[]> {
  return query<PilihanRs>(
    "SELECT rumah_sakit_id, nama, jarak_km::float8 AS jarak_km FROM cari_rs_terdekat($1, $2, 3)",
    [lat, lng],
  );
}

export type RiwayatTugas = {
  penugasan_id: number;
  status: "selesai" | "dibatalkan";
  kode_insiden: string;
  jenis_kejadian: string;
  kelurahan: string;
  waktu_ditugaskan: Date;
  waktu_tiba: Date | null;
  waktu_selesai: Date | null;
  rumah_sakit: string | null;
};

export async function ambilRiwayat(unitId: number): Promise<RiwayatTugas[]> {
  return query<RiwayatTugas>(
    `SELECT p.id AS penugasan_id, p.status, 'INS-' || lpad(ins.id::text, 4, '0') AS kode_insiden,
            jk.nama AS jenis_kejadian, w.kelurahan,
            p.waktu_ditugaskan, p.waktu_tiba, p.waktu_selesai, rs.nama AS rumah_sakit
       FROM penugasan p
       JOIN insiden ins       ON ins.id = p.insiden_id
       JOIN jenis_kejadian jk ON jk.id = ins.jenis_kejadian_id
       JOIN wilayah w         ON w.id = ins.wilayah_id
       LEFT JOIN rumah_sakit rs ON rs.id = p.rumah_sakit_id
      WHERE p.unit_id = $1 AND p.status IN ('selesai', 'dibatalkan')
      ORDER BY p.waktu_ditugaskan DESC
      LIMIT 50`,
    [unitId],
  );
}

/** Tugas unit yang selesai dalam 15 menit terakhir, untuk pesan konfirmasi di halaman Tugas. */
export async function ambilTugasBaruSelesai(unitId: number): Promise<{ kode_insiden: string; rumah_sakit: string | null } | null> {
  const [t] = await query<{ kode_insiden: string; rumah_sakit: string | null }>(
    `SELECT 'INS-' || lpad(p.insiden_id::text, 4, '0') AS kode_insiden, rs.nama AS rumah_sakit
       FROM penugasan p LEFT JOIN rumah_sakit rs ON rs.id = p.rumah_sakit_id
      WHERE p.unit_id = $1 AND p.status = 'selesai' AND p.waktu_selesai > now() - INTERVAL '15 minutes'
      ORDER BY p.waktu_selesai DESC
      LIMIT 1`,
    [unitId],
  );
  return t ?? null;
}

export type RingkasanBulan = { tugas_selesai: number; median_menit_tempuh: number | null };

/** Ringkasan bulan berjalan (WIB): jumlah tugas selesai dan median ditugaskan → tiba dari v_waktu_respons. */
export async function ambilRingkasanBulan(unitId: number): Promise<RingkasanBulan> {
  const [r] = await query<RingkasanBulan>(
    `WITH awal AS (
       SELECT date_trunc('month', now() AT TIME ZONE 'Asia/Jakarta') AT TIME ZONE 'Asia/Jakarta' AS t
     )
     SELECT
       (SELECT COUNT(*) FROM penugasan p, awal
         WHERE p.unit_id = $1 AND p.status = 'selesai' AND p.waktu_ditugaskan >= awal.t)::int AS tugas_selesai,
       (SELECT PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY v.menit_tempuh)::float8
          FROM v_waktu_respons v JOIN penugasan p ON p.id = v.penugasan_id, awal
         WHERE p.unit_id = $1 AND v.waktu_ditugaskan >= awal.t) AS median_menit_tempuh`,
    [unitId],
  );
  return r!;
}
