import { z } from "zod";
import { json } from "@/lib/api";
import { aksiAdmin, bacaBody, idDari } from "@/lib/api-admin";
import { withTransaction } from "@/lib/db";
import { kodeInsiden, kunciLaporanBaru } from "@/lib/queries/dispatch";

const skema = z.object({ insiden_id: z.number({ error: "Pilih insiden tujuan." }).int().positive() });

/** POST /api/admin/laporan/[id]/gabung — tandai laporan sebagai duplikat dari insiden yang masih berjalan. */
export const POST = aksiAdmin(async ({ request, admin, params }) => {
  const laporanId = idDari(params);
  if (!laporanId) return json({ pesan: "Laporan tidak ditemukan." }, 404);
  const body = await bacaBody(request, skema);
  if (body.galat) return body.galat;

  const hasil = await withTransaction(admin.id, async (client) => {
    const lap = await kunciLaporanBaru(client, laporanId);
    if (lap === "tidak_ada") return { status: 404, pesan: "Laporan tidak ditemukan." };
    if (lap === "sudah_diproses") return { status: 409, pesan: "Laporan ini sudah diproses admin lain." };

    // FOR SHARE: insiden tidak boleh ditutup di tengah transaksi ini.
    const { rows } = await client.query<{ status: string }>("SELECT status FROM insiden WHERE id = $1 FOR SHARE", [
      body.data.insiden_id,
    ]);
    if (!rows[0]) return { status: 404, pesan: "Insiden tujuan tidak ditemukan." };
    if (rows[0].status === "selesai") return { status: 409, pesan: "Insiden tujuan sudah selesai." };

    await client.query(
      `UPDATE laporan_masuk
          SET status = 'duplikat', insiden_id = $2, diverifikasi_oleh = $3
        WHERE id = $1`,
      [laporanId, body.data.insiden_id, admin.id],
    );
    return { status: 200, pesan: null };
  });

  if (hasil.pesan) return json({ pesan: hasil.pesan }, hasil.status);
  return json({ insiden_id: body.data.insiden_id, kode: kodeInsiden(body.data.insiden_id) });
});
