import { z } from "zod";
import { json } from "@/lib/api";
import { bacaBody } from "@/lib/api-admin";
import { aksiPetugas } from "@/lib/api-petugas";
import { query } from "@/lib/db";
import { endpointPushSah } from "@/lib/push";

const endpoint = z
  .string({ error: "Langganan notifikasi tidak valid." })
  .max(1000, "Langganan notifikasi tidak valid.")
  .refine(endpointPushSah, "Layanan push browser ini tidak dikenal.");
const kunci = (panjang: number) =>
  z
    .string({ error: "Kunci langganan tidak valid." })
    .regex(/^[A-Za-z0-9_-]+={0,2}$/, "Kunci langganan tidak valid.")
    .refine((k) => Buffer.from(k, "base64url").length === panjang, "Kunci langganan tidak valid.");

const skemaSimpan = z.object({
  endpoint,
  keys: z.object({ p256dh: kunci(65), auth: kunci(16) }, { error: "Kunci langganan tidak valid." }),
});
const skemaHapus = z.object({ endpoint });

function namaPerangkat(ua: string): string {
  const browser = /Edg/.test(ua) ? "Edge" : /OPR|Opera/.test(ua) ? "Opera" : /Firefox|FxiOS/.test(ua) ? "Firefox" : /Chrome|CriOS/.test(ua) ? "Chrome" : /Safari/.test(ua) ? "Safari" : "Browser";
  const os = /Android/.test(ua) ? "Android" : /iPhone|iPad/.test(ua) ? "iPhone" : /Windows/.test(ua) ? "Windows" : /Mac OS/.test(ua) ? "Mac" : /Linux/.test(ua) ? "Linux" : "perangkat lain";
  return `${browser} di ${os}`;
}

/** POST /api/push/langganan — simpan perangkat ini sebagai penerima notifikasi tugas. */
export const POST = aksiPetugas(async ({ request, petugas }) => {
  const body = await bacaBody(request, skemaSimpan);
  if (body.galat) return body.galat;

  // Endpoint unik per browser: jika petugas lain masuk di perangkat yang sama, langganan berpindah pemilik.
  await query(
    `INSERT INTO langganan_notifikasi (user_id, endpoint, kunci_p256dh, kunci_auth, perangkat)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (endpoint) DO UPDATE
       SET user_id = EXCLUDED.user_id, kunci_p256dh = EXCLUDED.kunci_p256dh,
           kunci_auth = EXCLUDED.kunci_auth, perangkat = EXCLUDED.perangkat, aktif = true`,
    [petugas.id, body.data.endpoint, body.data.keys.p256dh, body.data.keys.auth, namaPerangkat(request.headers.get("user-agent") ?? "")],
  );
  return json({ ok: true }, 201);
});

/** DELETE /api/push/langganan — hentikan notifikasi ke perangkat ini (hanya milik sendiri). */
export const DELETE = aksiPetugas(async ({ request, petugas }) => {
  const body = await bacaBody(request, skemaHapus);
  if (body.galat) return body.galat;
  await query("UPDATE langganan_notifikasi SET aktif = false WHERE endpoint = $1 AND user_id = $2", [
    body.data.endpoint,
    petugas.id,
  ]);
  return json({ ok: true });
});
