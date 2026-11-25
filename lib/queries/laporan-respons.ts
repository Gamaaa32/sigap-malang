import "server-only";
import { query } from "@/lib/db";

export const PERIODE_LAPORAN = {
  "30h": { label: "30 hari terakhir", interval: "30 days" },
  "3b": { label: "3 bulan terakhir", interval: "3 months" },
  "12b": { label: "12 bulan terakhir", interval: "12 months" },
} as const;
export type PeriodeLaporan = keyof typeof PERIODE_LAPORAN;

export function periodeLaporanDari(nilai: unknown): PeriodeLaporan {
  return nilai === "3b" || nilai === "12b" ? nilai : "30h";
}

export type RingkasanRespons = {
  median_total: number | null;
  median_dispatch: number | null;
  median_tempuh: number | null;
  jumlah_penugasan: number;
  jumlah_insiden: number;
  sejak: Date;
  sampai: Date;
};
export type ResponsKecamatan = { kecamatan: string; jenis_unit: "ambulans" | "polisi"; jumlah: number; median: number };
export type RekapInstansi = {
  instansi: string;
  jumlah: number;
  median: number | null;
  terlama: number | null;
  dibatalkan: number;
};
export type Mingguan = { mulai: string; jumlah: number };
export type Rawan = { kelurahan: string; kecamatan: string; jumlah: number };

export async function ambilLaporanRespons(periode: PeriodeLaporan) {
  const p = [PERIODE_LAPORAN[periode].interval];
  const [ringkasan, kecamatan, instansi, mingguan, rawan] = await Promise.all([
    query<RingkasanRespons>(
      `SELECT PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY v.menit_total)::float8    AS median_total,
              PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY v.menit_dispatch)::float8 AS median_dispatch,
              PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY v.menit_tempuh)::float8   AS median_tempuh,
              COUNT(*)::int AS jumlah_penugasan,
              (SELECT COUNT(*) FROM insiden WHERE waktu_kejadian >= now() - $1::interval)::int AS jumlah_insiden,
              now() - $1::interval AS sejak, now() AS sampai
         FROM v_waktu_respons v
        WHERE v.waktu_ditugaskan >= now() - $1::interval`,
      p,
    ),
    query<ResponsKecamatan>(
      `SELECT kecamatan, jenis_unit, jumlah_penugasan::int AS jumlah, median_menit::float8 AS median
         FROM ringkasan_waktu_respons(now() - $1::interval)`,
      p,
    ),
    query<RekapInstansi>(
      `SELECT instansi, jumlah_penugasan::int AS jumlah, median_menit::float8 AS median,
              terlama_menit::float8 AS terlama, jumlah_dibatalkan::int AS dibatalkan
         FROM rekap_instansi(now() - $1::interval)`,
      p,
    ),
    query<Mingguan>("SELECT minggu_mulai::text AS mulai, jumlah_insiden::int AS jumlah FROM insiden_per_minggu(8)"),
    query<Rawan>(
      "SELECT kelurahan, kecamatan, jumlah_insiden::int AS jumlah FROM titik_rawan(now() - $1::interval) LIMIT 5",
      p,
    ),
  ]);
  return { ringkasan: ringkasan[0]!, kecamatan, instansi, mingguan, rawan };
}

/** Baris CSV: satu baris per penugasan yang unitnya sudah tiba (v_waktu_respons), waktu dalam WIB. */
export async function ambilBarisCsv(periode: PeriodeLaporan): Promise<Record<string, string | null>[]> {
  return query<Record<string, string | null>>(
    `SELECT 'INS-' || lpad(insiden_id::text, 4, '0') AS insiden,
            kecamatan, kelurahan, jenis_unit, kode_unit, instansi,
            to_char(waktu_lapor      AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM-DD HH24:MI:SS') AS waktu_lapor,
            to_char(waktu_ditugaskan AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM-DD HH24:MI:SS') AS waktu_ditugaskan,
            to_char(waktu_tiba       AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM-DD HH24:MI:SS') AS waktu_tiba,
            replace(menit_dispatch::text, '.', ',') AS menit_dispatch,
            replace(menit_tempuh::text, '.', ',')   AS menit_tempuh,
            replace(menit_total::text, '.', ',')    AS menit_total
       FROM v_waktu_respons
      WHERE waktu_ditugaskan >= now() - $1::interval
      ORDER BY waktu_ditugaskan, kode_unit`,
    [PERIODE_LAPORAN[periode].interval],
  );
}
