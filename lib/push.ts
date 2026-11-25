import "server-only";
import { sendNotification, WebPushError } from "web-push";
import { query } from "@/lib/db";
import { getEnvPush } from "@/lib/env";

export type IsiPush = {
  judul: string;
  isi: string;
  /** Notifikasi dengan tag sama saling menggantikan di perangkat. */
  tag: string;
  url: string;
  /** Tautan Google Maps untuk aksi "Lihat rute"; tanpa ini aksi tidak ditampilkan. */
  rute?: string;
  penting?: boolean;
};

/**
 * Hanya layanan push resmi browser. Endpoint dikirim klien, jadi tanpa daftar ini
 * server bisa disuruh mengirim permintaan ke alamat mana pun (SSRF).
 */
const HOST_PUSH = [
  /^fcm\.googleapis\.com$/, // Chrome, Edge Android, Opera
  /^([a-z0-9-]+\.)*push\.services\.mozilla\.com$/, // Firefox
  /^([a-z0-9-]+\.)*push\.apple\.com$/, // Safari
  /^([a-z0-9-]+\.)*notify\.windows\.com$/, // Edge Windows
];

export function endpointPushSah(endpoint: string): boolean {
  try {
    const u = new URL(endpoint);
    return u.protocol === "https:" && u.port === "" && !u.username && !u.password && HOST_PUSH.some((h) => h.test(u.hostname));
  } catch {
    return false;
  }
}

type Langganan = { id: number; endpoint: string; kunci_p256dh: string; kunci_auth: string };
export type HasilPush = { terkirim: number; gagal: number; dinonaktifkan: number };

async function kirimKeLangganan(daftar: Langganan[], isi: IsiPush): Promise<HasilPush> {
  const hasil: HasilPush = { terkirim: 0, gagal: 0, dinonaktifkan: 0 };
  if (daftar.length === 0) return hasil;
  const env = getEnvPush();

  await Promise.all(
    daftar.map(async (l) => {
      if (!endpointPushSah(l.endpoint)) {
        hasil.gagal++;
        console.warn(`[push] Langganan ${l.id} dilewati: bukan layanan push yang dikenal.`);
        return;
      }
      try {
        await sendNotification(
          { endpoint: l.endpoint, keys: { p256dh: l.kunci_p256dh, auth: l.kunci_auth } },
          JSON.stringify(isi),
          {
            vapidDetails: {
              subject: env.VAPID_SUBJECT,
              publicKey: env.NEXT_PUBLIC_VAPID_PUBLIC_KEY,
              privateKey: env.VAPID_PRIVATE_KEY,
            },
            TTL: 10 * 60, // tugas darurat yang lebih lama dari 10 menit tidak perlu disusulkan
            urgency: "high",
            timeout: 10_000,
          },
        );
        hasil.terkirim++;
        await query("UPDATE langganan_notifikasi SET terakhir_berhasil = now() WHERE id = $1", [l.id]);
      } catch (err) {
        const kode = err instanceof WebPushError ? err.statusCode : undefined;
        if (kode === 404 || kode === 410) {
          // Gagal permanen: izin dicabut atau langganan kedaluwarsa.
          hasil.dinonaktifkan++;
          await query("UPDATE langganan_notifikasi SET aktif = false WHERE id = $1", [l.id]);
        } else {
          hasil.gagal++;
          console.warn(`[push] Langganan ${l.id} gagal (${kode ?? (err as Error).message}); tetap aktif.`);
        }
      }
    }),
  );
  return hasil;
}

/** Kirim ke semua perangkat aktif milik petugas unit. */
export async function kirimPushKeUnit(unitId: number, isi: IsiPush): Promise<HasilPush> {
  const daftar = await query<Langganan>(
    `SELECT l.id, l.endpoint, l.kunci_p256dh, l.kunci_auth
       FROM langganan_notifikasi l
       JOIN users u ON u.id = l.user_id
      WHERE l.aktif AND u.aktif AND u.unit_id = $1`,
    [unitId],
  );
  return kirimKeLangganan(daftar, isi);
}

/** Kirim ke perangkat milik satu pengguna (notifikasi uji). */
export async function kirimPushKeUser(userId: number, isi: IsiPush): Promise<HasilPush> {
  const daftar = await query<Langganan>(
    "SELECT id, endpoint, kunci_p256dh, kunci_auth FROM langganan_notifikasi WHERE aktif AND user_id = $1",
    [userId],
  );
  return kirimKeLangganan(daftar, isi);
}

/**
 * Notifikasi tugas darurat untuk penugasan yang SUDAH di-COMMIT.
 * Dipanggil lewat after(); kegagalan push tidak boleh memengaruhi penugasan.
 */
export async function kirimPushPenugasan(penugasanIds: number[]): Promise<void> {
  try {
    const tugas = await query<{
      unit_id: number;
      kode_unit: string;
      kode_insiden: string;
      keparahan: string;
      jenis: string;
      korban: number;
      tempat: string;
      lat: number;
      lng: number;
      jarak: number | null;
    }>(
      `SELECT u.id AS unit_id, u.kode_unit,
              'INS-' || lpad(ins.id::text, 4, '0') AS kode_insiden,
              upper(ins.tingkat_keparahan) AS keparahan,
              jk.nama AS jenis, ins.jumlah_korban AS korban,
              concat_ws(', ', ins.alamat, w.kelurahan) AS tempat,
              ins.lat::float8 AS lat, ins.lng::float8 AS lng,
              CASE WHEN u.lat IS NULL THEN NULL
                   ELSE jarak_km(u.lat, u.lng, ins.lat, ins.lng)::float8 END AS jarak
         FROM penugasan p
         JOIN unit u            ON u.id = p.unit_id
         JOIN insiden ins       ON ins.id = p.insiden_id
         JOIN jenis_kejadian jk ON jk.id = ins.jenis_kejadian_id
         JOIN wilayah w         ON w.id = ins.wilayah_id
        WHERE p.id = ANY($1) AND p.status = 'ditugaskan'`,
      [penugasanIds],
    );
    await Promise.all(
      tugas.map(async (t) => {
        const jarak = t.jarak === null ? "" : ` · ${t.jarak.toFixed(1).replace(".", ",")} km dari ${t.kode_unit}`;
        const hasil = await kirimPushKeUnit(t.unit_id, {
          judul: `TUGAS DARURAT · ${t.keparahan} · ${t.kode_insiden}`,
          isi: `${t.jenis}, ${t.korban} korban. ${t.tempat}${jarak}.`,
          tag: `tugas-${t.kode_insiden}`,
          url: "/petugas/tugas",
          rute: `https://www.google.com/maps/dir/?api=1&destination=${t.lat},${t.lng}&travelmode=driving`,
        });
        console.info(
          `[push] ${t.kode_insiden} → ${t.kode_unit}: ${hasil.terkirim} terkirim, ${hasil.gagal} gagal, ${hasil.dinonaktifkan} dinonaktifkan`,
        );
      }),
    );
  } catch (err) {
    console.error("[push] Gagal mengirim notifikasi penugasan:", err);
  }
}
