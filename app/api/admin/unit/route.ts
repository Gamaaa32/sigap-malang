import { z } from "zod";
import { json } from "@/lib/api";
import { aksiAdmin, bacaBody } from "@/lib/api-admin";
import { query } from "@/lib/db";

const skema = z.object({
  kode_unit: z
    .string({ error: "Isi kode unit." })
    .trim()
    .toUpperCase()
    .min(3, "Kode unit minimal 3 karakter.")
    .max(20, "Kode unit maksimal 20 karakter.")
    .regex(/^[A-Z0-9]+(-[A-Z0-9]+)*$/, "Kode unit hanya huruf, angka, dan strip, contoh AMB-PSC-03."),
  jenis: z.enum(["ambulans", "polisi"], { error: "Pilih jenis unit." }),
  instansi_id: z.number({ error: "Pilih instansi." }).int().positive(),
  plat_nomor: z
    .string({ error: "Isi plat nomor." })
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{1,2} ?[0-9]{1,4} ?[A-Z]{0,3}$/, "Plat nomor tidak valid, contoh N 1234 AB.")
    // Disamakan formatnya agar UNIQUE plat_nomor tidak lolos karena beda spasi.
    .transform((p) => p.replace(/^([A-Z]+) ?([0-9]+) ?([A-Z]*)$/, "$1 $2 $3").trim()),
});

/** POST /api/admin/unit — tambah unit. Kecocokan jenis unit dan instansi dijaga trigger cek_unit_instansi. */
export const POST = aksiAdmin(async ({ request }) => {
  const body = await bacaBody(request, skema);
  if (body.galat) return body.galat;
  const d = body.data;
  const [baris] = await query<{ id: number }>(
    `INSERT INTO unit (instansi_id, kode_unit, jenis, plat_nomor)
     VALUES ($1, $2, $3, $4)
     RETURNING id`,
    [d.instansi_id, d.kode_unit, d.jenis, d.plat_nomor],
  );
  return json({ id: baris!.id, kode_unit: d.kode_unit }, 201);
});
