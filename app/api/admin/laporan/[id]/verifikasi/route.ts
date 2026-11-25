import { z } from "zod";
import { json } from "@/lib/api";
import { aksiAdmin, bacaBody, idDari } from "@/lib/api-admin";
import { withTransaction } from "@/lib/db";
import { kodeInsiden, kunciLaporanBaru } from "@/lib/queries/dispatch";

const skema = z.object({
  jenis_kejadian_id: z.number({ error: "Pilih jenis kejadian." }).int().positive(),
  tingkat_keparahan: z.enum(["ringan", "sedang", "berat"], { error: "Pilih tingkat keparahan." }),
  jumlah_korban: z
    .number({ error: "Isi jumlah korban." })
    .int("Jumlah korban harus bilangan bulat.")
    .min(0, "Jumlah korban tidak boleh negatif.")
    .max(200, "Jumlah korban terlalu besar."),
  wilayah_id: z.number({ error: "Pilih kelurahan." }).int().positive(),
  alamat: z.string().trim().max(200, "Alamat maksimal 200 karakter.").optional().nullable(),
});

/**
 * POST /api/admin/laporan/[id]/verifikasi — jadikan laporan sebuah insiden baru.
 * Satu transaksi: kunci laporan, INSERT insiden, UPDATE laporan menjadi terverifikasi.
 */
export const POST = aksiAdmin(async ({ request, admin, params }) => {
  const laporanId = idDari(params);
  if (!laporanId) return json({ pesan: "Laporan tidak ditemukan." }, 404);
  const body = await bacaBody(request, skema);
  if (body.galat) return body.galat;
  const d = body.data;

  const hasil = await withTransaction(admin.id, async (client) => {
    const lap = await kunciLaporanBaru(client, laporanId);
    if (lap === "tidak_ada") return { status: 404, pesan: "Laporan tidak ditemukan." } as const;
    if (lap === "sudah_diproses") return { status: 409, pesan: "Laporan ini sudah diproses admin lain." } as const;

    const { rows } = await client.query<{ id: number }>(
      `INSERT INTO insiden (jenis_kejadian_id, wilayah_id, dibuat_oleh, lat, lng, alamat,
                            waktu_kejadian, jumlah_korban, tingkat_keparahan)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING id`,
      [d.jenis_kejadian_id, d.wilayah_id, admin.id, lap.lat, lap.lng, d.alamat || null, lap.waktu_masuk, d.jumlah_korban, d.tingkat_keparahan],
    );
    const insidenId = rows[0]!.id;
    await client.query(
      `UPDATE laporan_masuk
          SET status = 'terverifikasi', insiden_id = $2, diverifikasi_oleh = $3
        WHERE id = $1`,
      [laporanId, insidenId, admin.id],
    );
    return { status: 201, insiden_id: insidenId } as const;
  });

  if ("pesan" in hasil) return json({ pesan: hasil.pesan }, hasil.status);
  return json({ insiden_id: hasil.insiden_id, kode: kodeInsiden(hasil.insiden_id) }, 201);
});
