import { z } from "zod";
import { json } from "@/lib/api";
import { bacaBody } from "@/lib/api-admin";
import { aksiPetugas } from "@/lib/api-petugas";
import { query } from "@/lib/db";

const skema = z.object({
  lat: z.number({ error: "Lokasi tidak valid." }).min(-90).max(90),
  lng: z.number({ error: "Lokasi tidak valid." }).min(-180).max(180),
});

/**
 * Klien mengirim paling sering tiap 30 detik. Server memberi toleransi 5 detik
 * untuk jitter timer, jadi kiriman lebih rapat dari 25 detik ditolak.
 */
const JEDA_MINIMAL = "25 seconds";

/** POST /api/petugas/lokasi — perbarui lokasi terakhir unit petugas. */
export const POST = aksiPetugas(async ({ request, petugas }) => {
  const body = await bacaBody(request, skema);
  if (body.galat) return body.galat;

  // Batas kirim dicek di query yang sama dengan UPDATE (atomik).
  const [baris] = await query<{ lokasi_diperbarui_at: Date }>(
    `UPDATE unit
        SET lat = $2, lng = $3, lokasi_diperbarui_at = now()
      WHERE id = $1
        AND (lokasi_diperbarui_at IS NULL OR lokasi_diperbarui_at <= now() - $4::interval)
      RETURNING lokasi_diperbarui_at`,
    [petugas.unit_id, Number(body.data.lat.toFixed(6)), Number(body.data.lng.toFixed(6)), JEDA_MINIMAL],
  );
  if (!baris) return json({ pesan: "Lokasi baru saja terkirim. Kiriman berikutnya paling cepat 30 detik lagi." }, 429);
  return json({ lokasi_diperbarui_at: baris.lokasi_diperbarui_at });
});
