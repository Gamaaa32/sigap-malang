import { after } from "next/server";
import { z } from "zod";
import { json } from "@/lib/api";
import { aksiAdmin, bacaBody } from "@/lib/api-admin";
import { withTransaction } from "@/lib/db";
import { kirimPushPenugasan } from "@/lib/push";

const skema = z.object({
  insiden_id: z.number({ error: "Insiden belum dipilih." }).int().positive(),
  unit: z
    .array(
      z.object({
        unit_id: z.number().int().positive(),
        rumah_sakit_id: z.number().int().positive().nullable().optional(),
      }),
      { error: "Pilih minimal satu unit." },
    )
    .min(1, "Pilih minimal satu unit.")
    .max(4, "Maksimal 4 unit sekaligus.")
    .refine((u) => new Set(u.map((x) => x.unit_id)).size === u.length, "Unit yang sama dipilih dua kali."),
});

/**
 * POST /api/admin/penugasan — tugaskan satu atau beberapa unit ke insiden.
 * Satu transaksi: semua unit berhasil ditugaskan atau tidak sama sekali.
 * Validasi unit tersedia (dengan row lock), status unit, riwayat, dan status insiden
 * dikerjakan trigger validasi_penugasan_baru dan setelah_status_penugasan.
 */
export const POST = aksiAdmin(async ({ request, admin }) => {
  const body = await bacaBody(request, skema);
  if (body.galat) return body.galat;
  const { insiden_id, unit } = body.data;

  const ids = await withTransaction(admin.id, async (client) => {
    const hasil: number[] = [];
    // Unit dikunci dengan urutan tetap agar dua admin tidak saling menunggu (deadlock).
    for (const u of [...unit].sort((a, b) => a.unit_id - b.unit_id)) {
      const { rows } = await client.query<{ id: number }>(
        `INSERT INTO penugasan (insiden_id, unit_id, rumah_sakit_id, ditugaskan_oleh)
         VALUES ($1, $2, $3, $4)
         RETURNING id`,
        [insiden_id, u.unit_id, u.rumah_sakit_id ?? null, admin.id],
      );
      hasil.push(rows[0]!.id);
    }
    return hasil;
  });

  // Transaksi di atas sudah COMMIT. Push dikirim setelah respons, jadi admin tidak menunggu
  // layanan push, dan penugasan yang di-ROLLBACK tidak pernah mengirim notifikasi.
  after(() => kirimPushPenugasan(ids));
  return json({ penugasan_id: ids }, 201);
});
