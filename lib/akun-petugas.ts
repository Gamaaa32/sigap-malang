import "server-only";
import { randomInt } from "node:crypto";
import { adminAuth } from "@/lib/firebase-admin";

// Tanpa karakter yang mudah tertukar (0/O, 1/l/I) karena dibacakan atau disalin manual.
const HURUF = "ABCDEFGHJKMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";

/** Kata sandi sementara acak, contoh Sgp-7Kq2-mX9d-Tn4v. Hanya ditampilkan sekali. */
export function buatSandiSementara(): string {
  const blok = () => Array.from({ length: 4 }, () => HURUF[randomInt(HURUF.length)]).join("");
  return `Sgp-${blok()}-${blok()}-${blok()}`;
}

export function kodeFirebase(err: unknown): string | undefined {
  return (err as { code?: string } | null)?.code;
}

/** Pasang kata sandi sementara baru, tandai wajib diganti, dan cabut sesi lama. */
export async function resetSandiSementara(uid: string): Promise<string> {
  const auth = adminAuth();
  const sandi = buatSandiSementara();
  const klaim = (await auth.getUser(uid)).customClaims ?? {};
  // Penanda dipasang sebelum kata sandi, jadi sandi sementara tidak pernah berlaku tanpa penanda.
  await auth.setCustomUserClaims(uid, { ...klaim, wajib_ganti_sandi: true });
  await auth.updateUser(uid, { password: sandi });
  await auth.revokeRefreshTokens(uid);
  return sandi;
}
