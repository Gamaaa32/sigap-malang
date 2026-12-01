import "server-only";
import type { PoolClient } from "pg";
import { query } from "@/lib/db";
import { cctvTerdekat, type CctvDekat } from "@/lib/queries/cctv";

export { ambilCctv, type Cctv } from "@/lib/queries/cctv";

/** Radius petunjuk duplikat (km), dipakai fungsi cari_insiden_dekat(). */
export const RADIUS_DUPLIKAT_KM = 0.5;

export type Ringkasan = {
  laporan_baru: number;
  insiden_aktif: number;
  ambulans_tersedia: number;
  polisi_tersedia: number;
  /** now() database dalam milidetik, acuan umur laporan di dashboard. */
  waktu_server: number;
};

export type LaporanAntre = {
  id: number;
  kode: string;
  sumber: "web" | "112";
  deskripsi: string;
  lat: number;
  lng: number;
  waktu_masuk: Date;
  jenis_kejadian_id: number | null;
  jenis: string | null;
  perkiraan_korban: number | null;
  pelapor: string | null;
  no_hp_pelapor: string | null;
  duplikat: { insiden_id: number; kode: string; jarak_km: number }[];
};

export type InsidenBerjalan = {
  id: number;
  kode: string;
  status: "aktif" | "ditangani";
  jenis: string;
  tingkat_keparahan: "ringan" | "sedang" | "berat";
  alamat: string | null;
  kelurahan: string;
  lat: number;
  lng: number;
  jumlah_korban: number;
  penugasan_berjalan: number;
};

export type UnitPeta = {
  id: number;
  kode_unit: string;
  jenis: "ambulans" | "polisi";
  status: "tersedia" | "bertugas" | "nonaktif";
  lat: number;
  lng: number;
};

export type RumahSakit = { id: number; nama: string; lat: number; lng: number };


export type PenugasanAktif = {
  penugasan_id: number;
  status: "ditugaskan" | "berangkat" | "di_lokasi";
  waktu_ditugaskan: Date;
  kode_unit: string;
  jenis_unit: "ambulans" | "polisi";
  insiden_id: number;
  jenis_kejadian: string;
  tingkat_keparahan: string;
  rumah_sakit_tujuan: string | null;
};

export type Wilayah = { id: number; kecamatan: string; kelurahan: string };

export const kodeInsiden = (id: number) => `INS-${String(id).padStart(4, "0")}`;

export async function ambilRingkasan(): Promise<Ringkasan> {
  const [r] = await query<Ringkasan>(
    `SELECT (SELECT COUNT(*) FROM laporan_masuk WHERE status = 'baru')::int                     AS laporan_baru,
            (SELECT COUNT(*) FROM insiden WHERE status IN ('aktif', 'ditangani'))::int           AS insiden_aktif,
            (SELECT COUNT(*) FROM unit WHERE jenis = 'ambulans' AND status = 'tersedia')::int    AS ambulans_tersedia,
            (SELECT COUNT(*) FROM unit WHERE jenis = 'polisi'   AND status = 'tersedia')::int    AS polisi_tersedia,
            (EXTRACT(EPOCH FROM now()) * 1000)::float8                                         AS waktu_server`,
  );
  return r!;
}

/** Antrean laporan baru (terbaru di atas) + petunjuk duplikat dari cari_insiden_dekat(). */
export async function ambilAntrean(): Promise<LaporanAntre[]> {
  return query<LaporanAntre>(
    `SELECT lm.id,
            'LPR-' || lpad(lm.id::text, 4, '0') AS kode,
            lm.sumber, lm.deskripsi,
            lm.lat::float8 AS lat, lm.lng::float8 AS lng,
            lm.waktu_masuk, lm.jenis_kejadian_id, jk.nama AS jenis, lm.perkiraan_korban,
            u.nama AS pelapor, lm.no_hp_pelapor,
            COALESCE(dup.daftar, '[]'::json) AS duplikat
       FROM laporan_masuk lm
       LEFT JOIN users u          ON u.id = lm.pelapor_id
       LEFT JOIN jenis_kejadian jk ON jk.id = lm.jenis_kejadian_id
       LEFT JOIN LATERAL (
              SELECT json_agg(json_build_object(
                       'insiden_id', d.insiden_id,
                       'kode', 'INS-' || lpad(d.insiden_id::text, 4, '0'),
                       'jarak_km', d.jarak_km) ORDER BY d.jarak_km) AS daftar
                FROM cari_insiden_dekat(lm.lat, lm.lng, $1) d
       ) dup ON true
      WHERE lm.status = 'baru'
      ORDER BY lm.waktu_masuk DESC`,
    [RADIUS_DUPLIKAT_KM],
  );
}

export async function ambilInsidenBerjalan(): Promise<InsidenBerjalan[]> {
  return query<InsidenBerjalan>(
    `SELECT ins.id, 'INS-' || lpad(ins.id::text, 4, '0') AS kode, ins.status,
            jk.nama AS jenis, ins.tingkat_keparahan, ins.alamat, w.kelurahan,
            ins.lat::float8 AS lat, ins.lng::float8 AS lng, ins.jumlah_korban,
            (SELECT COUNT(*) FROM penugasan p
              WHERE p.insiden_id = ins.id
                AND p.status IN ('ditugaskan', 'berangkat', 'di_lokasi'))::int AS penugasan_berjalan
       FROM insiden ins
       JOIN jenis_kejadian jk ON jk.id = ins.jenis_kejadian_id
       JOIN wilayah w         ON w.id = ins.wilayah_id
      WHERE ins.status IN ('aktif', 'ditangani')
      ORDER BY ins.created_at DESC`,
  );
}

export async function ambilUnitPeta(): Promise<UnitPeta[]> {
  return query<UnitPeta>(
    `SELECT id, kode_unit, jenis, status, lat::float8 AS lat, lng::float8 AS lng
       FROM unit
      WHERE lat IS NOT NULL AND status <> 'nonaktif'
      ORDER BY kode_unit`,
  );
}

export async function ambilRumahSakit(): Promise<RumahSakit[]> {
  return query<RumahSakit>(
    "SELECT id, nama, lat::float8 AS lat, lng::float8 AS lng FROM rumah_sakit WHERE punya_igd ORDER BY nama",
  );
}

export async function ambilPenugasanAktif(): Promise<PenugasanAktif[]> {
  return query<PenugasanAktif>(
    `SELECT penugasan_id, status, waktu_ditugaskan, kode_unit, jenis_unit, insiden_id,
            jenis_kejadian, tingkat_keparahan, rumah_sakit_tujuan
       FROM v_penugasan_aktif
      ORDER BY waktu_ditugaskan DESC`,
  );
}

export async function ambilWilayah(): Promise<Wilayah[]> {
  return query<Wilayah>("SELECT id, kecamatan, kelurahan FROM wilayah ORDER BY kecamatan, kelurahan");
}

// ---------------------------------------------------------------------------
// Saran unit dan rumah sakit (fungsi cari_unit_terdekat / cari_rs_terdekat)
// ---------------------------------------------------------------------------

export type SaranUnit = {
  unit_id: number;
  kode_unit: string;
  instansi: string;
  jarak_km: number;
  /** Umur lokasi terakhir dalam menit; null jika belum pernah terkirim. */
  umur_lokasi_menit: number | null;
  /** Jumlah petugas aktif di unit. 0 = tidak ada yang menerima tugas. */
  petugas: number;
};

/** Lebih banyak dari yang dibutuhkan, agar unit siap tidak tertutup unit tanpa petugas. */
const JUMLAH_SARAN = 5;
const SQL_SARAN = `SELECT c.unit_id, c.kode_unit, c.instansi, c.jarak_km::float8 AS jarak_km,
              (EXTRACT(EPOCH FROM now() - c.lokasi_diperbarui_at) / 60)::int AS umur_lokasi_menit,
              (SELECT COUNT(*) FROM users us WHERE us.unit_id = c.unit_id AND us.aktif)::int AS petugas
         FROM cari_unit_terdekat($1, $2, $3, $4) c
        ORDER BY c.jarak_km`;
export type SaranRs = { rumah_sakit_id: number; nama: string; jarak_km: number };

export type Saran = {
  insiden: { id: number; kode: string; status: string; lat: number; lng: number };
  ambulans: SaranUnit[];
  polisi: SaranUnit[];
  rumah_sakit: SaranRs[];
  cctv: CctvDekat[];
  sudah_ditugaskan: { kode_unit: string; jenis: string; status: string }[];
};

export async function ambilSaran(insidenId: number): Promise<Saran | null> {
  const [ins] = await query<Saran["insiden"]>(
    `SELECT id, 'INS-' || lpad(id::text, 4, '0') AS kode, status, lat::float8 AS lat, lng::float8 AS lng
       FROM insiden WHERE id = $1`,
    [insidenId],
  );
  if (!ins) return null;
  const [ambulans, polisi, rumah_sakit, cctv, sudah_ditugaskan] = await Promise.all([
    query<SaranUnit>(SQL_SARAN, [ins.lat, ins.lng, "ambulans", JUMLAH_SARAN]),
    query<SaranUnit>(SQL_SARAN, [ins.lat, ins.lng, "polisi", JUMLAH_SARAN]),
    query<SaranRs>(
      "SELECT rumah_sakit_id, nama, jarak_km::float8 AS jarak_km FROM cari_rs_terdekat($1, $2, 3)",
      [ins.lat, ins.lng],
    ),
    cctvTerdekat(ins.lat, ins.lng),
    query<Saran["sudah_ditugaskan"][number]>(
      `SELECT u.kode_unit, u.jenis, p.status
         FROM penugasan p JOIN unit u ON u.id = p.unit_id
        WHERE p.insiden_id = $1 AND p.status <> 'dibatalkan'
        ORDER BY p.waktu_ditugaskan`,
      [insidenId],
    ),
  ]);
  return { insiden: ins, ambulans, polisi, rumah_sakit, cctv, sudah_ditugaskan };
}

// ---------------------------------------------------------------------------
// Helper transaksi: mengunci laporan yang masih 'baru'
// ---------------------------------------------------------------------------

export type LaporanTerkunci = { id: number; lat: string; lng: string; waktu_masuk: Date };

/** SELECT ... FOR UPDATE: admin lain yang memproses laporan yang sama akan menunggu, lalu ditolak. */
export async function kunciLaporanBaru(client: PoolClient, laporanId: number): Promise<LaporanTerkunci | "tidak_ada" | "sudah_diproses"> {
  const { rows } = await client.query<LaporanTerkunci & { status: string }>(
    "SELECT id, lat, lng, waktu_masuk, status FROM laporan_masuk WHERE id = $1 FOR UPDATE",
    [laporanId],
  );
  const l = rows[0];
  if (!l) return "tidak_ada";
  if (l.status !== "baru") return "sudah_diproses";
  return l;
}
