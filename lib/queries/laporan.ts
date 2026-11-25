import "server-only";
import { query, withTransaction } from "@/lib/db";

export type JenisKejadian = { id: number; nama: string };

export async function daftarJenisKejadian(): Promise<JenisKejadian[]> {
  return query<JenisKejadian>("SELECT id, nama FROM jenis_kejadian ORDER BY prioritas, id");
}

/** Jeda minimal antarlaporan dari akun yang sama. */
export const JEDA_LAPORAN = "2 minutes";

export type LaporanBaru = {
  lat: number;
  lng: number;
  deskripsi: string;
  jenis_kejadian_id: number | null;
  perkiraan_korban: number;
};

/**
 * Menyimpan laporan warga (sumber 'web'). Batas kirim per akun dijaga advisory lock:
 * permintaan bersamaan dari akun yang sama antre, lalu yang kedua melihat laporan pertama.
 * Tanpa kunci, beberapa permintaan sekaligus bisa sama-sama lolos NOT EXISTS.
 * Mengembalikan null jika terkena batas.
 */
export async function buatLaporanWarga(
  pelaporId: number,
  data: LaporanBaru,
): Promise<{ id: number; waktu_masuk: Date } | null> {
  return withTransaction(pelaporId, async (client) => {
    await client.query("SELECT pg_advisory_xact_lock(hashtext('laporan_warga'), $1)", [pelaporId]);
    const { rows } = await client.query<{ id: number; waktu_masuk: Date }>(
      `INSERT INTO laporan_masuk
              (pelapor_id, sumber, lat, lng, deskripsi, jenis_kejadian_id, perkiraan_korban)
       SELECT $1, 'web', $2, $3, $4, $5, $6
        WHERE NOT EXISTS (
              SELECT 1 FROM laporan_masuk
               WHERE pelapor_id = $1
                 AND waktu_masuk > now() - $7::interval)
       RETURNING id, waktu_masuk`,
      [pelaporId, data.lat, data.lng, data.deskripsi, data.jenis_kejadian_id, data.perkiraan_korban, JEDA_LAPORAN],
    );
    return rows[0] ?? null;
  });
}

export type StatusWarga = "diterima" | "diverifikasi" | "ditangani" | "selesai" | "digabung" | "ditolak";

export type LaporanSaya = {
  id: number;
  kode: string;
  status_laporan: "baru" | "terverifikasi" | "duplikat" | "ditolak";
  status_warga: StatusWarga;
  deskripsi: string;
  jenis: string | null;
  perkiraan_korban: number | null;
  waktu_masuk: Date;
  kelurahan: string | null;
  kecamatan: string | null;
  unit_dikirim: number;
  waktu_unit_dikirim: Date | null;
  waktu_unit_tiba: Date | null;
  waktu_selesai: Date | null;
  unit: string[];
};

/**
 * Laporan milik satu pelapor beserta perkembangan insidennya.
 * Status untuk warga diturunkan dari status laporan, penugasan, dan insiden.
 */
export async function laporanMilik(pelaporId: number, laporanId?: number): Promise<LaporanSaya[]> {
  return query<LaporanSaya>(
    `SELECT lm.id,
            'LPR-' || lpad(lm.id::text, 4, '0')            AS kode,
            lm.status                                       AS status_laporan,
            CASE
              WHEN lm.status = 'ditolak'              THEN 'ditolak'
              WHEN lm.status = 'duplikat'             THEN 'digabung'
              WHEN lm.status = 'baru'                 THEN 'diterima'
              WHEN ins.status = 'selesai'             THEN 'selesai'
              WHEN COALESCE(pen.jumlah, 0) > 0        THEN 'ditangani'
              ELSE 'diverifikasi'
            END                                             AS status_warga,
            lm.deskripsi,
            COALESCE(jki.nama, jkl.nama)                    AS jenis,
            lm.perkiraan_korban,
            lm.waktu_masuk,
            w.kelurahan,
            w.kecamatan,
            COALESCE(pen.jumlah, 0)::int                    AS unit_dikirim,
            pen.pertama                                     AS waktu_unit_dikirim,
            pen.tiba                                        AS waktu_unit_tiba,
            CASE WHEN ins.status = 'selesai' THEN pen.selesai END AS waktu_selesai,
            COALESCE(pen.unit, '{}')                        AS unit
       FROM laporan_masuk lm
       LEFT JOIN jenis_kejadian jkl ON jkl.id = lm.jenis_kejadian_id
       LEFT JOIN insiden ins        ON ins.id = lm.insiden_id
       LEFT JOIN jenis_kejadian jki ON jki.id = ins.jenis_kejadian_id
       LEFT JOIN wilayah w          ON w.id = ins.wilayah_id
       LEFT JOIN LATERAL (
              SELECT COUNT(*)                         AS jumlah,
                     MIN(p.waktu_ditugaskan)          AS pertama,
                     MIN(p.waktu_tiba)                AS tiba,
                     MAX(p.waktu_selesai)             AS selesai,
                     array_agg(u.kode_unit ORDER BY u.kode_unit) AS unit
                FROM penugasan p
                JOIN unit u ON u.id = p.unit_id
               WHERE p.insiden_id = ins.id
                 AND p.status <> 'dibatalkan'
       ) pen ON true
      WHERE lm.pelapor_id = $1
        AND ($2::int IS NULL OR lm.id = $2)
      ORDER BY lm.waktu_masuk DESC`,
    [pelaporId, laporanId ?? null],
  );
}
