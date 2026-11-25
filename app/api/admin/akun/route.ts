import { z } from "zod";
import { json } from "@/lib/api";
import { aksiAdmin, bacaBody } from "@/lib/api-admin";
import { buatSandiSementara, kodeFirebase } from "@/lib/akun-petugas";
import { query } from "@/lib/db";
import { adminAuth } from "@/lib/firebase-admin";

const skema = z
  .object({
    nama: z
      .string({ error: "Isi nama lengkap." })
      .trim()
      .min(3, "Nama lengkap minimal 3 karakter.")
      .max(100, "Nama lengkap maksimal 100 karakter."),
    role: z.enum(["polisi", "ambulans", "admin"], { error: "Pilih role." }),
    email_lokal: z
      .string({ error: "Isi email." })
      .trim()
      .toLowerCase()
      .max(60, "Email terlalu panjang.")
      .regex(/^[a-z0-9]+([._-][a-z0-9]+)*$/, "Email hanya boleh huruf kecil, angka, titik, garis bawah, dan strip."),
    unit_id: z.number().int().positive().nullable().optional(),
  })
  .refine((d) => d.role === "admin" || d.unit_id, "Pilih unit untuk petugas.")
  .refine((d) => d.role !== "admin" || !d.unit_id, "Admin tidak terhubung ke unit.");

/**
 * POST /api/admin/akun — buat akun polisi, ambulans, atau admin.
 * Akun Firebase dibuat dulu, lalu INSERT users. Jika INSERT gagal, akun Firebase dihapus lagi.
 * Domain email dikunci sesuai role; CHECK role_sesuai_email dan trigger cek_unit_petugas tetap menjaga.
 */
export const POST = aksiAdmin(async ({ request }) => {
  const body = await bacaBody(request, skema);
  if (body.galat) return body.galat;
  const { nama, role, email_lokal, unit_id } = body.data;
  const email = `${email_lokal}@${role}.sigap.id`;

  const [ada] = await query("SELECT 1 FROM users WHERE email = $1", [email]);
  if (ada) return json({ pesan: "Email ini sudah terdaftar" }, 409);

  const auth = adminAuth();
  const sandi = buatSandiSementara();
  const buat = async () =>
    (await auth.createUser({ email, displayName: nama, password: sandi, emailVerified: true })).uid;
  let uid: string;
  try {
    uid = await buat();
  } catch (err) {
    if (kodeFirebase(err) !== "auth/email-already-exists") throw err;
    // API key Firebase bersifat publik, jadi siapa pun bisa membuat akun berdomain petugas langsung di Firebase.
    // Akun seperti itu tidak punya baris users (tidak bisa masuk SIGAP) dan boleh digantikan.
    const penduduk = await auth.getUserByEmail(email);
    const [terpakai] = await query("SELECT 1 FROM users WHERE firebase_uid = $1", [penduduk.uid]);
    if (terpakai) return json({ pesan: "Email ini sudah punya akun login di Firebase" }, 409);
    await auth.deleteUser(penduduk.uid);
    uid = await buat();
  }

  try {
    await auth.setCustomUserClaims(uid, { wajib_ganti_sandi: true });
    const [baris] = await query<{ id: number }>(
      `INSERT INTO users (firebase_uid, nama, email, role, unit_id)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id`,
      [uid, nama, email, role, role === "admin" ? null : unit_id],
    );
    return json({ id: baris!.id, email, sandi_sementara: sandi }, 201);
  } catch (err) {
    await auth
      .deleteUser(uid)
      .catch((e) => console.error(`[akun] Akun Firebase ${uid} gagal dihapus:`, kodeFirebase(e)));
    throw err; // pelanggaran constraint atau trigger diterjemahkan aksiAdmin menjadi 409
  }
});
