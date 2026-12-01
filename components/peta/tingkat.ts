/** Tingkat kerawanan kelurahan dari jumlah insiden (legenda peta publik). */
export type Tingkat = { label: "Tinggi" | "Sedang" | "Rendah"; warna: string; badge: string };

export function tingkatRawan(jumlah: number): Tingkat {
  if (jumlah >= 10) return { label: "Tinggi", warna: "#C50F1F", badge: "badge-bahaya" };
  if (jumlah >= 5) return { label: "Sedang", warna: "#BC4B09", badge: "badge-peringatan" };
  return { label: "Rendah", warna: "#616161", badge: "" };
}

export const LEGENDA: { label: string; warna: string }[] = [
  { label: "Tinggi (10+)", warna: "#C50F1F" },
  { label: "Sedang (5 sampai 9)", warna: "#BC4B09" },
  { label: "Rendah (1 sampai 4)", warna: "#616161" },
];
