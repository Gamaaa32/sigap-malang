/** Memanggil API admin dan melempar Error berisi pesan server (bahasa Indonesia) jika gagal. */
export async function kirimJson<T = unknown>(url: string, method: "GET" | "POST" | "PATCH" = "POST", body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as T & { pesan?: string };
  if (!res.ok) throw new Error(data.pesan ?? "Terjadi kesalahan di server. Coba lagi.");
  return data;
}

export function menitSejak(d: Date | string, sekarang: number) {
  return Math.max(0, Math.floor((sekarang - new Date(d).getTime()) / 60000));
}

export function umur(d: Date | string, sekarang: number) {
  const m = menitSejak(d, sekarang);
  if (m < 60) return `${m} mnt`;
  const j = Math.floor(m / 60);
  return j < 24 ? `${j} jam` : `${Math.floor(j / 24)} hari`;
}
