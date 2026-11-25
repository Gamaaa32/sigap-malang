/** Tingkat kerawanan kelurahan dari jumlah insiden (legenda peta publik). */
export type Tingkat = { label: "Tinggi" | "Sedang" | "Rendah"; warna: string };

export function tingkatRawan(jumlah: number): Tingkat {
  if (jumlah >= 10) return { label: "Tinggi", warna: "#B42318" };
  if (jumlah >= 5) return { label: "Sedang", warna: "#B54708" };
  return { label: "Rendah", warna: "#5B6370" };
}

export const LEGENDA: { label: string; warna: string }[] = [
  { label: "Tinggi (10+)", warna: "#B42318" },
  { label: "Sedang (5–9)", warna: "#B54708" },
  { label: "Rendah (1–4)", warna: "#5B6370" },
];
