import { z } from "zod";
import { json } from "@/lib/api";
import { aksiAdmin, bacaBody, idDari } from "@/lib/api-admin";
import { query } from "@/lib/db";

const skema = z.object({ aktif: z.boolean({ error: "Nilai aktif tidak valid." }) });

/** PATCH /api/admin/unit/[id] — tersedia ↔ nonaktif. Status 'bertugas' hanya diatur trigger penugasan. */
export const PATCH = aksiAdmin(async ({ request, params }) => {
  const id = idDari(params);
  if (!id) return json({ pesan: "Unit tidak ditemukan." }, 404);
  const body = await bacaBody(request, skema);
  if (body.galat) return body.galat;

  const [unit] = await query("SELECT 1 FROM unit WHERE id = $1", [id]);
  if (!unit) return json({ pesan: "Unit tidak ditemukan." }, 404);
  const [baris] = await query<{ status: string }>(
    `UPDATE unit
        SET status = CASE WHEN $2 THEN 'tersedia' ELSE 'nonaktif' END
      WHERE id = $1
        AND status <> 'bertugas'
        AND NOT EXISTS (
              SELECT 1 FROM penugasan p
               WHERE p.unit_id = unit.id AND p.status IN ('ditugaskan', 'berangkat', 'di_lokasi'))
      RETURNING status`,
    [id, body.data.aktif],
  );
  if (!baris) return json({ pesan: "Unit sedang bertugas. Tunggu tugas selesai atau batalkan penugasannya." }, 409);
  return json({ status: baris.status });
});
