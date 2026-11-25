import "server-only";

type HasilMasuk = { idToken: string; uid: string } | { galat: "salah" | "terlalu_sering" | "lainnya" };

/**
 * Memeriksa email + kata sandi ke Firebase dari server (Admin SDK tidak punya fungsi ini).
 * Dipakai untuk memastikan kata sandi lama sebelum diganti.
 */
export async function masukDenganSandi(email: string, sandi: string): Promise<HasilMasuk> {
  const kunci = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  if (!kunci) throw new Error("NEXT_PUBLIC_FIREBASE_API_KEY belum diisi.");
  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${encodeURIComponent(kunci)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password: sandi, returnSecureToken: true }),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    },
  );
  const d = (await res.json().catch(() => ({}))) as {
    idToken?: string;
    localId?: string;
    error?: { message?: string };
  };
  if (res.ok && d.idToken && d.localId) return { idToken: d.idToken, uid: d.localId };
  const kode = d.error?.message ?? "";
  if (/^(INVALID_LOGIN_CREDENTIALS|INVALID_PASSWORD|EMAIL_NOT_FOUND)/.test(kode)) return { galat: "salah" };
  if (kode.startsWith("TOO_MANY_ATTEMPTS")) return { galat: "terlalu_sering" };
  return { galat: "lainnya" };
}
