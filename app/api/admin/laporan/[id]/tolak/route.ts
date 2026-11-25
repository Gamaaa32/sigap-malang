import { json } from "@/lib/api";
import { aksiAdmin, idDari } from "@/lib/api-admin";
import { withTransaction } from "@/lib/db";
import { kunciLaporanBaru } from "@/lib/queries/dispatch";

/** POST /api/admin/laporan/[id]/tolak — tolak laporan (palsu, uji coba, atau di luar cakupan). */
export const POST = aksiAdmin(async ({ admin, params }) => {
  const laporanId = idDari(params);
  if (!laporanId) return json({ pesan: "Laporan tidak ditemukan." }, 404);

  const hasil = await withTransaction(admin.id, async (client) => {
    const lap = await kunciLaporanBaru(client, laporanId);
    if (lap === "tidak_ada") return { status: 404, pesan: "Laporan tidak ditemukan." };
    if (lap === "sudah_diproses") return { status: 409, pesan: "Laporan ini sudah diproses admin lain." };
    await client.query("UPDATE laporan_masuk SET status = 'ditolak', diverifikasi_oleh = $2 WHERE id = $1", [
      laporanId,
      admin.id,
    ]);
    return { status: 200, pesan: null };
  });

  if (hasil.pesan) return json({ pesan: hasil.pesan }, hasil.status);
  return json({ ok: true });
});
