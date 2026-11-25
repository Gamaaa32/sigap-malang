import "server-only";
import { query } from "@/lib/db";

export type Akun = {
  id: number;
  nama: string;
  email: string;
  role: "admin" | "polisi" | "ambulans";
  aktif: boolean;
  kode_unit: string | null;
};

/** Akun admin dan petugas. Akun warga tidak dikelola dari halaman ini. */
export async function ambilAkun(): Promise<Akun[]> {
  return query<Akun>(
    `SELECT us.id, us.nama, us.email, us.role, us.aktif, u.kode_unit
       FROM users us LEFT JOIN unit u ON u.id = us.unit_id
      WHERE us.role <> 'user'
      ORDER BY us.created_at DESC, us.role, us.nama`,
  );
}

export type Unit = {
  id: number;
  kode_unit: string;
  jenis: "ambulans" | "polisi";
  instansi: string;
  plat_nomor: string;
  status: "tersedia" | "bertugas" | "nonaktif";
  lat: number | null;
  lng: number | null;
  lokasi_diperbarui_at: Date | null;
  petugas: string | null;
};

export async function ambilUnitMaster(): Promise<Unit[]> {
  return query<Unit>(
    `SELECT u.id, u.kode_unit, u.jenis, i.nama AS instansi, u.plat_nomor, u.status,
            u.lat::float8 AS lat, u.lng::float8 AS lng, u.lokasi_diperbarui_at,
            (SELECT string_agg(us.nama, ', ' ORDER BY us.nama)
               FROM users us WHERE us.unit_id = u.id AND us.aktif) AS petugas
       FROM unit u JOIN instansi i ON i.id = u.instansi_id
      ORDER BY u.jenis, u.kode_unit`,
  );
}

export type Instansi = { id: number; nama: string; jenis: "medis" | "polisi" };

export async function ambilInstansi(): Promise<Instansi[]> {
  return query<Instansi>("SELECT id, nama, jenis FROM instansi ORDER BY nama");
}
