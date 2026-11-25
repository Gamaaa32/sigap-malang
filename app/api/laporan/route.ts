import { aman, json } from "@/lib/api";
import { originSah, requireRoleApi } from "@/lib/auth";
import { query } from "@/lib/db";
import { buatLaporanWarga } from "@/lib/queries/laporan";
import { skemaLaporan } from "@/lib/validasi-laporan";

/** POST /api/laporan — warga mengirim laporan kecelakaan (sumber 'web'). */
export const POST = aman(async (request: Request) => {
  if (!originSah(request)) return json({ pesan: "Permintaan ditolak." }, 403);

  const akses = await requireRoleApi("user");
  if (akses.galat) return akses.galat;

  const body = skemaLaporan.safeParse(await request.json().catch(() => null));
  if (!body.success) return json({ pesan: body.error.issues[0]?.message ?? "Data laporan tidak valid." }, 400);

  if (body.data.jenis_kejadian_id !== null) {
    const [ada] = await query("SELECT 1 FROM jenis_kejadian WHERE id = $1", [body.data.jenis_kejadian_id]);
    if (!ada) return json({ pesan: "Jenis kejadian tidak dikenal." }, 400);
  }

  const hasil = await buatLaporanWarga(akses.user.id, body.data);
  if (!hasil) {
    return json(
      { pesan: "Kamu baru saja mengirim laporan. Tunggu 2 menit sebelum mengirim lagi, atau telepon 112 jika darurat." },
      429,
    );
  }
  return json({ id: hasil.id, kode: `LPR-${String(hasil.id).padStart(4, "0")}`, waktu_masuk: hasil.waktu_masuk }, 201);
});
