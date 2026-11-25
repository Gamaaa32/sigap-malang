import { z } from "zod";

/** Batas kotak Kota Malang (sedikit dilebarkan). Dipakai di klien dan server. */
export const BATAS_MALANG = { latMin: -8.06, latMax: -7.89, lngMin: 112.56, lngMax: 112.72 } as const;
export const PUSAT_MALANG: [number, number] = [-7.9666, 112.6326];

export function dalamMalang(lat: number, lng: number): boolean {
  return lat >= BATAS_MALANG.latMin && lat <= BATAS_MALANG.latMax && lng >= BATAS_MALANG.lngMin && lng <= BATAS_MALANG.lngMax;
}

export const MAKS_KORBAN = 50;

export const skemaLaporan = z
  .object({
    lat: z.number({ error: "Lokasi kejadian belum ditentukan." }).finite(),
    lng: z.number({ error: "Lokasi kejadian belum ditentukan." }).finite(),
    jenis_kejadian_id: z.number().int().positive().max(2_147_483_647).nullable(),
    perkiraan_korban: z
      .number({ error: "Perkiraan jumlah korban wajib diisi." })
      .int("Jumlah korban harus bilangan bulat.")
      .min(0, "Jumlah korban tidak boleh negatif.")
      .max(MAKS_KORBAN, `Jumlah korban maksimal ${MAKS_KORBAN}. Jika lebih, telepon 112.`),
    deskripsi: z
      .string({ error: "Keterangan wajib diisi." })
      .trim()
      .min(10, "Keterangan minimal 10 karakter, ceritakan singkat apa yang terjadi.")
      .max(500, "Keterangan maksimal 500 karakter."),
  })
  .refine((d) => dalamMalang(d.lat, d.lng), {
    message: "Lokasi berada di luar Kota Malang. SIGAP hanya melayani wilayah Kota Malang.",
    path: ["lat"],
  });

export type InputLaporan = z.infer<typeof skemaLaporan>;
