/** Label dan badge per jenis unit. Layar polisi dan ambulans memakai komponen yang sama. */
export type JenisUnit = "ambulans" | "polisi";

export const TEMA: Record<JenisUnit, { label: string; badge: string; singkat: string }> = {
  ambulans: { label: "Ambulans", badge: "badge-teal", singkat: "A" },
  polisi: { label: "Polisi", badge: "badge-biru", singkat: "P" },
};

export const LABEL_STATUS_UNIT = { tersedia: "Tersedia", bertugas: "Bertugas", nonaktif: "Nonaktif" } as const;
export const BADGE_STATUS_UNIT = { tersedia: "badge-ok", bertugas: "badge-peringatan", nonaktif: "" } as const;

export const LABEL_STATUS_TUGAS = {
  ditugaskan: "Ditugaskan",
  berangkat: "Berangkat",
  di_lokasi: "Di lokasi",
  selesai: "Selesai",
  dibatalkan: "Dibatalkan",
} as const;

export const CHIP_STATUS_TUGAS = {
  ditugaskan: "badge-kuning",
  berangkat: "badge-peringatan",
  di_lokasi: "badge-teal",
  selesai: "badge-ok",
  dibatalkan: "",
} as const;

export const CHIP_KEPARAHAN = {
  ringan: "badge-ok",
  sedang: "badge-peringatan",
  berat: "badge-bahaya",
} as const;

export const LABEL_KEPARAHAN = { ringan: "Ringan", sedang: "Sedang", berat: "Berat" } as const;

const fmtJam = new Intl.DateTimeFormat("id-ID", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" });
const fmtTgl = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", timeZone: "Asia/Jakarta" });

export const jam = (d: Date | string | null) => (d ? fmtJam.format(new Date(d)) : "belum");
export const tanggal = (d: Date | string) => fmtTgl.format(new Date(d));
