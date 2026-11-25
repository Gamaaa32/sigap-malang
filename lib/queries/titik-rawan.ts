import "server-only";
import { query } from "@/lib/db";

/** Periode peta publik: 30 hari atau 12 bulan terakhir. */
export const PERIODE = { "30h": "30 days", "12b": "12 months" } as const;
export type Periode = keyof typeof PERIODE;

export function periodeDari(nilai: unknown): Periode {
  return nilai === "30h" ? "30h" : "12b";
}

export type TitikRawan = {
  wilayah_id: number;
  kecamatan: string;
  kelurahan: string;
  jumlah_insiden: number;
  insiden_berat: number;
  jumlah_korban: number;
  lat: number;
  lng: number;
  jenis_terbanyak: string | null;
  ruas_terbanyak: string | null;
};

export type RingkasanTitikRawan = {
  periode: Periode;
  titik: TitikRawan[];
  total_insiden: number;
  jam_rawan: { jam_mulai: number; jam_selesai: number } | null;
};

/**
 * Data peta publik dari fungsi titik_rawan() dan jam_rawan() (db/02_logic.sql).
 * Tidak memuat data pelapor apa pun.
 */
export async function ambilTitikRawan(periode: Periode): Promise<RingkasanTitikRawan> {
  const interval = PERIODE[periode];
  const [titik, jam] = await Promise.all([
    query<TitikRawan>(
      `SELECT wilayah_id, kecamatan, kelurahan,
              jumlah_insiden::int, insiden_berat::int, jumlah_korban::int,
              lat_tengah::float8 AS lat, lng_tengah::float8 AS lng,
              jenis_terbanyak, ruas_terbanyak
         FROM titik_rawan(now() - $1::interval)`,
      [interval],
    ),
    query<{ jam_mulai: number; jam_selesai: number }>(
      "SELECT jam_mulai, jam_selesai FROM jam_rawan(now() - $1::interval)",
      [interval],
    ),
  ]);
  return {
    periode,
    titik,
    total_insiden: titik.reduce((n, t) => n + t.jumlah_insiden, 0),
    jam_rawan: jam[0] ?? null,
  };
}
