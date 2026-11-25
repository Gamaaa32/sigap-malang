/** Warna per role petugas (docs/DESIGN.md). Layar polisi dan ambulans memakai komponen yang sama. */
export type JenisUnit = "ambulans" | "polisi";

export const TEMA: Record<
  JenisUnit,
  { label: string; teks: string; header: string; teksLembut: string; aktif: string; garis: string; isi: string; }
> = {
  ambulans: {
    label: "AMBULANS",
    teks: "text-ambulans",
    header: "bg-ambulans",
    teksLembut: "text-ambulans-latar",
    aktif: "bg-ambulans-latar text-ambulans",
    garis: "border-ambulans text-ambulans",
    isi: "bg-ambulans",
  },
  polisi: {
    label: "POLISI",
    teks: "text-polisi",
    header: "bg-polisi",
    teksLembut: "text-polisi-latar",
    aktif: "bg-polisi-latar text-polisi",
    garis: "border-polisi text-polisi",
    isi: "bg-polisi",
  },
};

export const LABEL_STATUS_UNIT = { tersedia: "Tersedia", bertugas: "Bertugas", nonaktif: "Nonaktif" } as const;
export const TITIK_STATUS_UNIT = { tersedia: "bg-[#4ADE80]", bertugas: "bg-kuning", nonaktif: "bg-[#C9CED6]" } as const;

export const LABEL_STATUS_TUGAS = {
  ditugaskan: "Ditugaskan",
  berangkat: "Berangkat",
  di_lokasi: "Di lokasi",
  selesai: "Selesai",
  dibatalkan: "Dibatalkan",
} as const;

export const CHIP_STATUS_TUGAS = {
  ditugaskan: "bg-polisi-latar text-polisi",
  berangkat: "bg-sedang-latar text-sedang",
  di_lokasi: "bg-tersedia-latar text-tersedia",
  selesai: "bg-tersedia-latar text-tersedia",
  dibatalkan: "bg-[#E7E5DD] text-[#3A404A]",
} as const;

export const CHIP_KEPARAHAN = {
  ringan: "bg-ringan-latar text-ringan",
  sedang: "bg-sedang-latar text-sedang",
  berat: "bg-berat text-permukaan",
} as const;

const fmtJam = new Intl.DateTimeFormat("id-ID", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" });
const fmtTgl = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", timeZone: "Asia/Jakarta" });

export const jam = (d: Date | string | null) => (d ? fmtJam.format(new Date(d)) : "—");
export const tanggal = (d: Date | string) => fmtTgl.format(new Date(d));
