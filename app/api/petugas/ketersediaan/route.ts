import { z } from "zod";
import { json } from "@/lib/api";
import { bacaBody } from "@/lib/api-admin";
import { aksiPetugas } from "@/lib/api-petugas";
import { query } from "@/lib/db";

const skema = z.object({ siap: z.boolean({ error: "Nilai ketersediaan tidak valid." }) });

/**
 * PATCH /api/petugas/ketersediaan — unit siap menerima tugas (tersedia) atau istirahat (nonaktif).
 * Ditolak selama unit punya tugas aktif; status 'bertugas' hanya diatur trigger penugasan.
 */
export const PATCH = aksiPetugas(async ({ request, petugas }) => {
  const body = await bacaBody(request, skema);
  if (body.galat) return body.galat;

  const [baris] = await query<{ status: string }>(
    `UPDATE unit
        SET status = CASE WHEN $2 THEN 'tersedia' ELSE 'nonaktif' END
      WHERE id = $1
        AND status <> 'bertugas'
        AND NOT EXISTS (
              SELECT 1 FROM penugasan p
               WHERE p.unit_id = unit.id AND p.status IN ('ditugaskan', 'berangkat', 'di_lokasi'))
      RETURNING status`,
    [petugas.unit_id, body.data.siap],
  );
  if (!baris) return json({ pesan: "Tidak bisa diubah selama unit punya tugas aktif." }, 409);
  return json({ status: baris.status });
});
