import { z } from "zod";
import { json } from "@/lib/api";
import { aksiAdmin, bacaBody, idDari } from "@/lib/api-admin";
import { kodeFirebase } from "@/lib/akun-petugas";
import { withTransaction } from "@/lib/db";
import { adminAuth } from "@/lib/firebase-admin";

const skema = z.object({ aktif: z.boolean({ error: "Nilai aktif tidak valid." }) });

/** Dilempar di dalam transaksi agar perubahan users.aktif di-ROLLBACK. */
class AkunFirebaseHilang extends Error {}

/**
 * PATCH /api/admin/akun/[id] — aktifkan atau nonaktifkan akun petugas/admin. Akun tidak dihapus.
 * users.aktif dan status login Firebase berubah bersama: jika Firebase gagal, transaksi di-ROLLBACK.
 */
export const PATCH = aksiAdmin(async ({ request, admin, params }) => {
  const id = idDari(params);
  if (!id) return json({ pesan: "Akun tidak ditemukan." }, 404);
  const body = await bacaBody(request, skema);
  if (body.galat) return body.galat;
  const { aktif } = body.data;
  if (id === admin.id) return json({ pesan: "Kamu tidak bisa mengubah status akunmu sendiri." }, 409);

  try {
    const hasil = await withTransaction(admin.id, async (client) => {
      // Semua admin dikunci berurutan agar dua admin tidak bisa saling menonaktifkan bersamaan.
      const { rows: paraAdmin } = await client.query<{ id: number; aktif: boolean }>(
        "SELECT id, aktif FROM users WHERE role = 'admin' ORDER BY id FOR UPDATE",
      );
      if (!paraAdmin.some((a) => a.id === admin.id && a.aktif)) {
        return { status: 403, pesan: "Akunmu baru saja dinonaktifkan." };
      }
      const { rows } = await client.query<{ firebase_uid: string; unit_id: number | null }>(
        "SELECT firebase_uid, unit_id FROM users WHERE id = $1 AND role <> 'user' FOR UPDATE",
        [id],
      );
      const akun = rows[0];
      if (!akun) return { status: 404, pesan: "Akun tidak ditemukan." };

      if (!aktif && akun.unit_id) {
        // Baris unit dikunci, sama seperti trigger penugasan baru, jadi tidak ada tugas masuk di tengah jalan.
        await client.query("SELECT id FROM unit WHERE id = $1 FOR UPDATE", [akun.unit_id]);
        const { rows: cek } = await client.query<{ bertugas: boolean; petugas_lain: boolean }>(
          `SELECT EXISTS (SELECT 1 FROM penugasan p
                           WHERE p.unit_id = $1 AND p.status IN ('ditugaskan', 'berangkat', 'di_lokasi')) AS bertugas,
                  EXISTS (SELECT 1 FROM users u
                           WHERE u.unit_id = $1 AND u.aktif AND u.id <> $2) AS petugas_lain`,
          [akun.unit_id, id],
        );
        if (cek[0]!.bertugas && !cek[0]!.petugas_lain) {
          return { status: 409, pesan: "Unit petugas ini sedang bertugas dan tidak punya petugas lain. Tunggu tugas selesai." };
        }
      }

      await client.query("UPDATE users SET aktif = $2 WHERE id = $1", [id, aktif]);
      const auth = adminAuth();
      try {
        await auth.updateUser(akun.firebase_uid, { disabled: !aktif });
        if (!aktif) await auth.revokeRefreshTokens(akun.firebase_uid); // sesi yang berjalan langsung berakhir
      } catch (err) {
        if (kodeFirebase(err) !== "auth/user-not-found") throw err;
        // Menonaktifkan akun tanpa login Firebase tetap sah; mengaktifkannya tidak ada gunanya.
        if (aktif) throw new AkunFirebaseHilang();
      }
      return { status: 200, pesan: null };
    });
    if (hasil.pesan) return json({ pesan: hasil.pesan }, hasil.status);
    return json({ aktif });
  } catch (err) {
    if (err instanceof AkunFirebaseHilang) {
      return json({ pesan: "Akun login Firebase untuk petugas ini tidak ditemukan." }, 409);
    }
    throw err;
  }
});
