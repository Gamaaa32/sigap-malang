import { json } from "@/lib/api";
import { aksiAdmin, idDari } from "@/lib/api-admin";
import { withTransaction } from "@/lib/db";

/** POST /api/admin/insiden/[id]/selesai — tutup insiden jika tidak ada penugasan yang masih berjalan. */
export const POST = aksiAdmin(async ({ admin, params }) => {
  const id = idDari(params);
  if (!id) return json({ pesan: "Insiden tidak ditemukan." }, 404);

  const hasil = await withTransaction(admin.id, async (client) => {
    const { rows } = await client.query<{ status: string }>("SELECT status FROM insiden WHERE id = $1 FOR UPDATE", [id]);
    if (!rows[0]) return { status: 404, pesan: "Insiden tidak ditemukan." };
    if (rows[0].status === "selesai") return { status: 409, pesan: "Insiden ini sudah selesai." };

    const { rows: aktif } = await client.query<{ n: number }>(
      `SELECT COUNT(*)::int AS n FROM penugasan
        WHERE insiden_id = $1 AND status IN ('ditugaskan', 'berangkat', 'di_lokasi')`,
      [id],
    );
    if (aktif[0]!.n > 0) {
      return { status: 409, pesan: `Masih ada ${aktif[0]!.n} unit yang bertugas. Tunggu selesai atau batalkan dulu.` };
    }
    await client.query("UPDATE insiden SET status = 'selesai' WHERE id = $1", [id]);
    return { status: 200, pesan: null };
  });

  if (hasil.pesan) return json({ pesan: hasil.pesan }, hasil.status);
  return json({ ok: true });
});
