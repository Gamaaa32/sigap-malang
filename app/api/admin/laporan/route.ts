import { z } from "zod";
import { json } from "@/lib/api";
import { aksiAdmin } from "@/lib/api-admin";
import { query } from "@/lib/db";
import { skemaLaporan } from "@/lib/validasi-laporan";

const skemaHp = z.object({
  no_hp_pelapor: z
    .string()
    .trim()
    .regex(/^(\+62|0)[0-9-]{8,16}$/, "Nomor HP pelapor tidak valid, contoh 0812-3456-7890.")
    .nullable()
    .optional(),
});

/** POST /api/admin/laporan — admin menginput laporan yang diterima dari panggilan 112. */
export const POST = aksiAdmin(async ({ request }) => {
  const body = await request.json().catch(() => null);
  const laporan = skemaLaporan.safeParse(body);
  if (!laporan.success) return json({ pesan: laporan.error.issues[0]?.message ?? "Data laporan tidak valid." }, 400);
  const hp = skemaHp.safeParse(body ?? {});
  if (!hp.success) return json({ pesan: hp.error.issues[0]?.message ?? "Nomor HP tidak valid." }, 400);

  const d = laporan.data;
  // Laporan 112 tidak punya pelapor_id (CHECK laporan_web_punya_pelapor).
  const [baris] = await query<{ id: number }>(
    `INSERT INTO laporan_masuk (sumber, no_hp_pelapor, lat, lng, deskripsi, jenis_kejadian_id, perkiraan_korban)
     VALUES ('112', $1, $2, $3, $4, $5, $6)
     RETURNING id`,
    [hp.data.no_hp_pelapor || null, d.lat, d.lng, d.deskripsi, d.jenis_kejadian_id, d.perkiraan_korban],
  );
  return json({ id: baris!.id, kode: `LPR-${String(baris!.id).padStart(4, "0")}` }, 201);
});
