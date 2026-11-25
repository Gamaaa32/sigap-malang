import { json } from "@/lib/api";
import { aksiAdmin, idDari } from "@/lib/api-admin";
import { withTransaction } from "@/lib/db";

/**
 * POST /api/admin/penugasan/[id]/batal — batalkan penugasan yang masih berjalan.
 * Trigger mengisi waktu_selesai, mencatat riwayat, dan mengembalikan unit menjadi tersedia.
 */
export const POST = aksiAdmin(async ({ admin, params }) => {
  const id = idDari(params);
  if (!id) return json({ pesan: "Penugasan tidak ditemukan." }, 404);

  const baris = await withTransaction(admin.id, async (client) => {
    const { rows } = await client.query<{ id: number }>(
      `UPDATE penugasan SET status = 'dibatalkan'
        WHERE id = $1 AND status IN ('ditugaskan', 'berangkat', 'di_lokasi')
        RETURNING id`,
      [id],
    );
    return rows[0] ?? null;
  });

  if (!baris) return json({ pesan: "Penugasan tidak ditemukan atau sudah tidak berjalan." }, 409);
  return json({ ok: true });
});
