import { cookies } from "next/headers";
import { z } from "zod";
import { aman, json } from "@/lib/api";
import { originSah, pasangCookieSesi } from "@/lib/auth";
import { query } from "@/lib/db";
import { getEnvAuth, namaCookieSesi } from "@/lib/env";
import { adminAuth } from "@/lib/firebase-admin";
import { berandaUntukRole, type Role } from "@/lib/peran";

const skemaMasuk = z.object({
  idToken: z.string({ error: "Token login tidak ada." }).min(1, "Token login tidak ada."),
});

/** Batas umur login Firebase sebelum ditukar menjadi session cookie (rekomendasi Firebase). */
const BATAS_UMUR_LOGIN_DETIK = 5 * 60;

/** POST /api/session — tukar ID token Firebase menjadi session cookie httpOnly. */
export const POST = aman(async (request: Request) => {
  if (!originSah(request)) return json({ pesan: "Permintaan ditolak." }, 403);

  const body = skemaMasuk.safeParse(await request.json().catch(() => null));
  if (!body.success) return json({ pesan: body.error.issues[0]?.message ?? "Data tidak valid." }, 400);

  getEnvAuth(); // konfigurasi yang hilang adalah kesalahan server, bukan token tidak sah
  const auth = adminAuth();

  let uid: string;
  let wajibGanti: boolean;
  try {
    const token = await auth.verifyIdToken(body.data.idToken, true);
    if (Date.now() / 1000 - token.auth_time > BATAS_UMUR_LOGIN_DETIK) {
      return json({ pesan: "Login sudah terlalu lama. Silakan masuk ulang." }, 401);
    }
    uid = token.uid;
    wajibGanti = token.wajib_ganti_sandi === true;
  } catch {
    return json({ pesan: "Login tidak sah atau sudah kedaluwarsa. Silakan masuk ulang." }, 401);
  }

  // Role dibaca dari tabel users, bukan dari email atau klaim token.
  const [user] = await query<{ role: Role; aktif: boolean }>(
    "SELECT role, aktif FROM users WHERE firebase_uid = $1",
    [uid],
  );
  if (!user) {
    return json(
      { kode: "BELUM_TERDAFTAR", pesan: "Akun ini belum terdaftar di SIGAP. Silakan daftar sebagai warga." },
      404,
    );
  }
  if (!user.aktif) {
    return json({ pesan: "Akun ini sudah dinonaktifkan. Hubungi admin SIGAP." }, 403);
  }

  await pasangCookieSesi(body.data.idToken);
  // Petugas baru wajib mengganti kata sandi sementara sebelum memakai SIGAP.
  return json({ tujuan: wajibGanti ? "/ganti-sandi" : berandaUntukRole(user.role) });
});

/** DELETE /api/session — keluar: hapus cookie dan cabut refresh token Firebase. */
export const DELETE = aman(async (request: Request) => {
  if (!originSah(request)) return json({ pesan: "Permintaan ditolak." }, 403);

  const nama = namaCookieSesi();
  const toko = await cookies();
  const cookie = toko.get(nama)?.value;
  toko.delete(nama);

  if (cookie) {
    try {
      const klaim = await adminAuth().verifySessionCookie(cookie);
      await adminAuth().revokeRefreshTokens(klaim.sub);
    } catch {
      // Cookie sudah tidak sah; cukup dihapus.
    }
  }
  return json({ tujuan: "/masuk" });
});
