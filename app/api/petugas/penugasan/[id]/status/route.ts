import { z } from "zod";
import { json } from "@/lib/api";
import { bacaBody, idDari } from "@/lib/api-admin";
import { aksiPetugas } from "@/lib/api-petugas";
import { withTransaction } from "@/lib/db";

const skema = z.object({
  status: z.enum(["berangkat", "di_lokasi", "selesai"], { error: "Status tujuan tidak valid." }),
  rumah_sakit_id: z.number().int().positive().nullable().optional(),
});

/**
 * PATCH /api/petugas/penugasan/[id]/status — petugas memajukan status penugasan unitnya.
 * Urutan status, pengisian waktu, riwayat, dan status unit dikerjakan trigger
 * (validasi_status_penugasan, setelah_status_penugasan). Aplikasi hanya UPDATE status.
 */
export const PATCH = aksiPetugas(async ({ request, petugas, params }) => {
  const id = idDari(params);
  if (!id) return json({ pesan: "Penugasan tidak ditemukan." }, 404);
  const body = await bacaBody(request, skema);
  if (body.galat) return body.galat;
  const { status, rumah_sakit_id } = body.data;

  const hasil = await withTransaction(petugas.id, async (client) => {
    // Hanya penugasan milik unit petugas ini. Unit lain → 404 (tidak membocorkan keberadaannya).
    const { rows } = await client.query<{ rumah_sakit_id: number | null; jenis: string }>(
      `SELECT p.rumah_sakit_id, u.jenis
         FROM penugasan p JOIN unit u ON u.id = p.unit_id
        WHERE p.id = $1 AND p.unit_id = $2
        FOR UPDATE OF p`,
      [id, petugas.unit_id],
    );
    const p = rows[0];
    if (!p) return { status: 404, pesan: "Penugasan tidak ditemukan." } as const;
    if (status === "selesai" && p.jenis === "ambulans" && !(rumah_sakit_id ?? p.rumah_sakit_id)) {
      return { status: 400, pesan: "Pilih rumah sakit tujuan sebelum menandai selesai." } as const;
    }

    const upd = await client.query<{ status: string }>(
      `UPDATE penugasan
          SET status = $2, rumah_sakit_id = COALESCE($3, rumah_sakit_id)
        WHERE id = $1
        RETURNING status`,
      [id, status, rumah_sakit_id ?? null],
    );
    return { status: 200, baru: upd.rows[0]!.status } as const;
  });

  if ("pesan" in hasil) return json({ pesan: hasil.pesan }, hasil.status);
  return json({ status: hasil.baru });
});
