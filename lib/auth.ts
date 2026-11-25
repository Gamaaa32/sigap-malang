import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { forbidden, redirect } from "next/navigation";
import { connection } from "next/server";
import { query } from "@/lib/db";
import { getEnvAuth, namaCookieSesi } from "@/lib/env";
import { adminAuth } from "@/lib/firebase-admin";
import type { Role } from "@/lib/peran";

export type SessionUser = {
  id: number;
  firebase_uid: string;
  nama: string;
  email: string;
  role: Role;
  unit_id: number | null;
  /** Custom claim Firebase: masih memakai kata sandi sementara dari admin. */
  wajib_ganti_sandi: boolean;
};

type BarisUser = Omit<SessionUser, "wajib_ganti_sandi">;

/** Lama session cookie: 5 hari (batas Firebase: 5 menit sampai 14 hari). */
export const DURASI_SESI_MS = 5 * 24 * 60 * 60 * 1000;

/** Mencari akun aktif berdasarkan firebase_uid. Role selalu dari tabel users. */
export async function cariUserAktif(firebaseUid: string): Promise<BarisUser | null> {
  const [baris] = await query<BarisUser>(
    `SELECT id, firebase_uid, nama, email, role, unit_id
       FROM users
      WHERE firebase_uid = $1 AND aktif = true`,
    [firebaseUid],
  );
  return baris ?? null;
}

/**
 * Membaca session cookie, memverifikasinya ke Firebase (termasuk cek pencabutan),
 * lalu mengambil baris users. Mengembalikan null jika belum masuk, cookie tidak sah,
 * atau akun tidak ada / nonaktif. Di-cache per request.
 */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  const cookie = (await cookies()).get(namaCookieSesi())?.value;
  if (!cookie) return null;

  // Verifikasi memakai waktu saat ini (cek kedaluwarsa), jadi wajib dijalankan saat request.
  await connection();
  getEnvAuth(); // konfigurasi yang hilang adalah kesalahan server, bukan "belum masuk"
  let uid: string;
  let wajibGanti: boolean;
  try {
    const klaim = await adminAuth().verifySessionCookie(cookie, true);
    uid = klaim.uid;
    wajibGanti = klaim.wajib_ganti_sandi === true;
  } catch {
    return null; // kedaluwarsa, dicabut, atau dipalsukan
  }
  const user = await cariUserAktif(uid);
  return user && { ...user, wajib_ganti_sandi: wajibGanti };
});

/**
 * Wajib dipanggil di setiap halaman, Server Action, dan Route Handler yang dilindungi.
 * Belum masuk → redirect ke /masuk. Masih memakai kata sandi sementara → /ganti-sandi. Role tidak sesuai → 403 (forbidden()).
 */
export async function requireRole(...roles: Role[]): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect("/masuk");
  if (user.wajib_ganti_sandi) redirect("/ganti-sandi");
  if (!roles.includes(user.role)) forbidden();
  return user;
}

/** Versi Route Handler: mengembalikan Response 401/403 alih-alih redirect. */
export async function requireRoleApi(
  ...roles: Role[]
): Promise<{ user: SessionUser; galat?: never } | { user?: never; galat: Response }> {
  const user = await getSessionUser();
  if (!user) {
    return { galat: Response.json({ pesan: "Silakan masuk terlebih dahulu." }, { status: 401 }) };
  }
  if (user.wajib_ganti_sandi) {
    return {
      galat: Response.json(
        { kode: "WAJIB_GANTI_SANDI", pesan: "Ganti kata sandi sementaramu dulu." },
        { status: 403 },
      ),
    };
  }
  if (!roles.includes(user.role)) {
    return { galat: Response.json({ pesan: "Kamu tidak punya akses ke fitur ini." }, { status: 403 }) };
  }
  return { user };
}

/** Menolak permintaan lintas situs (perlindungan CSRF tambahan selain sameSite=lax). */
export function originSah(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).host === new URL(request.url).host;
  } catch {
    return false;
  }
}

/** Tukar ID token Firebase menjadi session cookie httpOnly (saat masuk dan setelah ganti kata sandi). */
export async function pasangCookieSesi(idToken: string): Promise<void> {
  const { SESSION_COOKIE_NAME } = getEnvAuth();
  const sessionCookie = await adminAuth().createSessionCookie(idToken, { expiresIn: DURASI_SESI_MS });
  (await cookies()).set(SESSION_COOKIE_NAME, sessionCookie, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: DURASI_SESI_MS / 1000,
  });
}
