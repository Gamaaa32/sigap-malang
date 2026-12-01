import "server-only";
import { query } from "@/lib/db";

/** Lokasi CCTV lalu lintas Pemkot Malang (sumber: cctv.malangkota.go.id). Data publik, untuk semua peran. */
export type Cctv = { id: number; nama: string; kecamatan: string; lat: number; lng: number };
export type CctvDekat = { cctv_id: number; nama: string; lat: number; lng: number; jarak_km: number };

/** Radius (km) CCTV yang ditampilkan di sekitar insiden. */
export const RADIUS_CCTV_KM = 1;

export async function ambilCctv(): Promise<Cctv[]> {
  return query<Cctv>("SELECT id, nama, kecamatan, lat::float8 AS lat, lng::float8 AS lng FROM cctv WHERE aktif ORDER BY id");
}

/** CCTV aktif terdekat dari sebuah titik, lewat fungsi database cari_cctv_terdekat. */
export async function cctvTerdekat(lat: number, lng: number, limit = 3): Promise<CctvDekat[]> {
  return query<CctvDekat>(
    `SELECT cctv_id, nama, lat::float8 AS lat, lng::float8 AS lng, jarak_km::float8 AS jarak_km
       FROM cari_cctv_terdekat($1, $2, $3, $4)`,
    [lat, lng, RADIUS_CCTV_KM, limit],
  );
}
