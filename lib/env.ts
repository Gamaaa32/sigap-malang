import "server-only";
import { z } from "zod";

const PESAN_SALIN_ENV = "Salin .env.example menjadi .env.local lalu isi nilainya.";

function wajib(nama: string) {
  return z
    .string({ error: `${nama} belum diisi. ${PESAN_SALIN_ENV}` })
    .trim()
    .min(1, `${nama} belum diisi. ${PESAN_SALIN_ENV}`);
}

function validasi<T extends z.ZodType>(skema: T, judul: string): z.infer<T> {
  const hasil = skema.safeParse(process.env);
  if (!hasil.success) {
    const pesan = hasil.error.issues.map((i) => i.message).join(" ");
    throw new Error(`${judul}: ${pesan}`);
  }
  return hasil.data;
}

// ---------------------------------------------------------------------------
// Database
// ---------------------------------------------------------------------------

const skemaDb = z.object({
  DATABASE_URL: wajib("DATABASE_URL").refine((nilai) => /^postgres(ql)?:\/\//.test(nilai), {
    message: "DATABASE_URL harus diawali postgres:// atau postgresql://.",
  }),
});

export type Env = z.infer<typeof skemaDb>;
let cacheDb: Env | undefined;

/**
 * Environment database. Divalidasi saat pertama dipakai (bukan saat import)
 * agar `next build` tidak gagal hanya karena modul ini ikut ter-import.
 */
export function getEnv(): Env {
  cacheDb ??= validasi(skemaDb, "Konfigurasi environment tidak valid");
  return cacheDb;
}

// ---------------------------------------------------------------------------
// Firebase Admin dan sesi
// ---------------------------------------------------------------------------

const skemaAuth = z.object({
  FIREBASE_ADMIN_PROJECT_ID: wajib("FIREBASE_ADMIN_PROJECT_ID"),
  FIREBASE_ADMIN_CLIENT_EMAIL: wajib("FIREBASE_ADMIN_CLIENT_EMAIL"),
  // Disimpan dengan \n literal di .env.local; dikembalikan menjadi baris baru di sini.
  FIREBASE_ADMIN_PRIVATE_KEY: wajib("FIREBASE_ADMIN_PRIVATE_KEY").transform((k) =>
    k.replace(/^"|"$/g, "").replace(/\\n/g, "\n"),
  ),
  SESSION_COOKIE_NAME: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9_-]+$/, "SESSION_COOKIE_NAME hanya boleh huruf, angka, _ dan -.")
    .default("sigap_session"),
});

export type EnvAuth = z.infer<typeof skemaAuth>;
let cacheAuth: EnvAuth | undefined;

export function getEnvAuth(): EnvAuth {
  cacheAuth ??= validasi(skemaAuth, "Konfigurasi Firebase Admin tidak valid");
  return cacheAuth;
}

/** Nama cookie sesi tanpa memvalidasi kredensial Firebase (untuk menghapus cookie). */
export function namaCookieSesi(): string {
  const nama = process.env.SESSION_COOKIE_NAME?.trim();
  return nama && /^[A-Za-z0-9_-]+$/.test(nama) ? nama : "sigap_session";
}

// ---------------------------------------------------------------------------
// Web Push (VAPID)
// ---------------------------------------------------------------------------

const PESAN_VAPID = "Jalankan npm run vapid:buat lalu jalankan ulang server.";

const skemaPush = z.object({
  NEXT_PUBLIC_VAPID_PUBLIC_KEY: wajib("NEXT_PUBLIC_VAPID_PUBLIC_KEY"),
  VAPID_PRIVATE_KEY: wajib("VAPID_PRIVATE_KEY"),
  VAPID_SUBJECT: wajib("VAPID_SUBJECT").refine((v) => /^(mailto:[^\s@[\]]+@[^\s@[\]]+|https:\/\/\S+)$/.test(v), {
    message: "VAPID_SUBJECT harus berupa mailto:alamat@email atau https://....",
  }),
});

export type EnvPush = z.infer<typeof skemaPush>;
let cachePush: EnvPush | undefined;

export function getEnvPush(): EnvPush {
  cachePush ??= validasi(skemaPush, `Konfigurasi Web Push tidak valid (${PESAN_VAPID})`);
  return cachePush;
}
