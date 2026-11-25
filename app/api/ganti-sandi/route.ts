import { z } from "zod";
import { aman, json } from "@/lib/api";
import { bacaBody } from "@/lib/api-admin";
import { getSessionUser, originSah, pasangCookieSesi } from "@/lib/auth";
import { adminAuth } from "@/lib/firebase-admin";
import { masukDenganSandi } from "@/lib/firebase-rest";
import { berandaUntukRole } from "@/lib/peran";

const skema = z
  .object({
    sandi_lama: z.string({ error: "Isi kata sandi lama." }).min(1, "Isi kata sandi lama.").max(200),
    sandi_baru: z
      .string({ error: "Isi kata sandi baru." })
      .min(8, "Kata sandi baru minimal 8 karakter.")
      .max(100, "Kata sandi baru maksimal 100 karakter."),
  })
  .refine((d) => d.sandi_lama !== d.sandi_baru, "Kata sandi baru harus berbeda dari yang lama.");

/**
 * POST /api/ganti-sandi — endpoint yang tetap boleh dipakai akun dengan kata sandi sementara.
 * Server memeriksa sandi lama, menyimpan yang baru, menghapus penanda, mencabut sesi lain, lalu membuat sesi baru.
 */
export const POST = aman(async (request: Request) => {
  if (!originSah(request)) return json({ pesan: "Permintaan ditolak." }, 403);
  const user = await getSessionUser();
  if (!user) return json({ pesan: "Silakan masuk terlebih dahulu." }, 401);
  const body = await bacaBody(request, skema);
  if (body.galat) return body.galat;

  const lama = await masukDenganSandi(user.email, body.data.sandi_lama);
  if ("galat" in lama) {
    if (lama.galat === "salah") return json({ pesan: "Kata sandi lama salah." }, 400);
    if (lama.galat === "terlalu_sering") {
      return json({ pesan: "Terlalu banyak percobaan. Coba lagi beberapa menit lagi." }, 429);
    }
    return json({ pesan: "Kata sandi lama tidak bisa diperiksa. Coba lagi." }, 502);
  }
  if (lama.uid !== user.firebase_uid) return json({ pesan: "Kata sandi lama salah." }, 400);

  const auth = adminAuth();
  await auth.updateUser(user.firebase_uid, { password: body.data.sandi_baru });
  const klaim = { ...(await auth.getUser(user.firebase_uid)).customClaims };
  delete klaim.wajib_ganti_sandi;
  await auth.setCustomUserClaims(user.firebase_uid, klaim);
  await auth.revokeRefreshTokens(user.firebase_uid); // sesi di perangkat lain berakhir

  const baru = await masukDenganSandi(user.email, body.data.sandi_baru);
  if ("galat" in baru) return json({ tujuan: "/masuk" }); // sandi sudah berganti; cukup masuk ulang
  await pasangCookieSesi(baru.idToken);
  return json({ tujuan: berandaUntukRole(user.role) });
});
