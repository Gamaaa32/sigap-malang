import { json } from "@/lib/api";
import { aksiAdmin, idDari } from "@/lib/api-admin";
import { kodeFirebase, resetSandiSementara } from "@/lib/akun-petugas";
import { query } from "@/lib/db";

/**
 * POST /api/admin/akun/[id]/sandi — kata sandi sementara baru untuk petugas yang lupa.
 * Email *.sigap.id tidak punya kotak masuk, jadi tautan "Lupa kata sandi" tidak akan sampai.
 */
export const POST = aksiAdmin(async ({ admin, params }) => {
  const id = idDari(params);
  if (!id) return json({ pesan: "Akun tidak ditemukan." }, 404);
  if (id === admin.id) return json({ pesan: "Kata sandi akunmu sendiri diganti lewat tautan Ganti kata sandi." }, 409);

  const [akun] = await query<{ firebase_uid: string; email: string; aktif: boolean }>(
    "SELECT firebase_uid, email, aktif FROM users WHERE id = $1 AND role <> 'user'",
    [id],
  );
  if (!akun) return json({ pesan: "Akun tidak ditemukan." }, 404);
  if (!akun.aktif) return json({ pesan: "Aktifkan akun ini dulu." }, 409);

  try {
    return json({ email: akun.email, sandi_sementara: await resetSandiSementara(akun.firebase_uid) });
  } catch (err) {
    if (kodeFirebase(err) === "auth/user-not-found") {
      return json({ pesan: "Akun login Firebase untuk petugas ini tidak ditemukan." }, 409);
    }
    throw err;
  }
});
