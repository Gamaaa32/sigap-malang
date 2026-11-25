import { z } from "zod";
import { aman, json } from "@/lib/api";
import { originSah } from "@/lib/auth";
import { query } from "@/lib/db";
import { adminAuth } from "@/lib/firebase-admin";
import { domainPetugas, PESAN_DOMAIN_PETUGAS } from "@/lib/peran";

const skemaDaftar = z.object({
  idToken: z.string({ error: "Token login tidak ada." }).min(1, "Token login tidak ada."),
  nama: z
    .string({ error: "Nama lengkap wajib diisi." })
    .trim()
    .min(2, "Nama lengkap minimal 2 karakter.")
    .max(100, "Nama lengkap maksimal 100 karakter."),
});

/** Akun Firebase yang baru dibuat dan ditolak boleh dihapus agar tidak menggantung. */
const BATAS_AKUN_BARU_MS = 10 * 60 * 1000;

/**
 * POST /api/daftar — pendaftaran warga. Akun Firebase dibuat di klien,
 * server memverifikasi token lalu menambah baris users dengan role 'user' (selalu).
 */
export const POST = aman(async (request: Request) => {
  if (!originSah(request)) return json({ pesan: "Permintaan ditolak." }, 403);

  const body = skemaDaftar.safeParse(await request.json().catch(() => null));
  if (!body.success) return json({ pesan: body.error.issues[0]?.message ?? "Data tidak valid." }, 400);

  const auth = adminAuth();
  let uid: string;
  let email: string;
  try {
    const token = await auth.verifyIdToken(body.data.idToken, true);
    if (!token.email) return json({ pesan: "Akun ini tidak memiliki email." }, 400);
    uid = token.uid;
    email = token.email.trim().toLowerCase();
  } catch {
    return json({ pesan: "Login tidak sah atau sudah kedaluwarsa. Silakan ulangi." }, 401);
  }

  const [sudahAda] = await query<{ id: number }>("SELECT id FROM users WHERE firebase_uid = $1", [uid]);
  if (sudahAda) return json({ pesan: "Akun ini sudah terdaftar. Silakan masuk." }, 409);

  if (domainPetugas(email)) {
    // Bersihkan akun Firebase yang baru saja dibuat dari halaman daftar publik.
    try {
      const rekaman = await auth.getUser(uid);
      const dibuat = Date.parse(rekaman.metadata.creationTime);
      if (Date.now() - dibuat < BATAS_AKUN_BARU_MS) await auth.deleteUser(uid);
    } catch {
      // abaikan; yang penting baris users tidak dibuat
    }
    return json({ pesan: PESAN_DOMAIN_PETUGAS }, 403);
  }

  try {
    await query(
      `INSERT INTO users (firebase_uid, nama, email, role)
       VALUES ($1, $2, $3, 'user')`,
      [uid, body.data.nama, email],
    );
  } catch (err) {
    const kode = (err as { code?: string }).code;
    if (kode === "23505") return json({ pesan: "Email ini sudah terdaftar. Silakan masuk." }, 409);
    if (kode === "23514") return json({ pesan: PESAN_DOMAIN_PETUGAS }, 403);
    throw err;
  }

  return json({ ok: true }, 201);
});
