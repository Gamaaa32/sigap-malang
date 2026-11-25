import "server-only";

type GalatPg = { code?: string; constraint?: string; message?: string };

const PESAN_CONSTRAINT: Record<string, string> = {
  satu_tugas_aktif_per_unit: "Unit ini sedang bertugas",
  satu_unit_per_insiden: "Unit ini sudah ditugaskan ke insiden ini",
  users_email_key: "Email ini sudah terdaftar",
  role_sesuai_email: "Domain email tidak sesuai dengan role",
  petugas_punya_unit: "Polisi dan ambulans wajib punya unit; admin tidak",
  unit_kode_unit_key: "Kode unit ini sudah dipakai",
  unit_plat_nomor_key: "Plat nomor ini sudah dipakai",
  laporan_terverifikasi_punya_insiden: "Laporan terverifikasi wajib terhubung ke insiden",
  laporan_diproses_punya_verifikator: "Laporan yang diproses wajib mencatat admin yang memprosesnya",
  laporan_web_punya_pelapor: "Laporan dari web wajib punya pelapor",
};

/**
 * Menerjemahkan error PostgreSQL menjadi pesan untuk admin/petugas.
 * Mengembalikan null jika error bukan pelanggaran aturan data (mis. koneksi putus).
 */
export function pesanGalatDb(err: unknown): string | null {
  const e = (err ?? {}) as GalatPg;
  if (e.constraint && PESAN_CONSTRAINT[e.constraint]) return PESAN_CONSTRAINT[e.constraint];
  switch (e.code) {
    case "P0001": // RAISE EXCEPTION dari trigger (db/02_logic.sql), sudah berbahasa Indonesia
      return e.message ?? "Perubahan ditolak oleh aturan database";
    case "23505":
      return "Data yang sama sudah ada";
    case "22003": // angka di luar rentang kolom, misalnya id melebihi INT
    case "23503":
      return "Data yang dirujuk tidak ditemukan";
    case "23514":
      return "Data tidak memenuhi aturan database";
    case "40001":
    case "40P01":
      return "Data sedang diubah pengguna lain. Coba lagi.";
  }
  return null;
}
