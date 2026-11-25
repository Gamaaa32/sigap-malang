import "server-only";
import { unstable_rethrow } from "next/navigation";

/** Respons JSON tanpa cache untuk Route Handler. */
export function json(data: unknown, status = 200): Response {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

/**
 * Membungkus Route Handler agar kesalahan tak terduga (mis. konfigurasi kosong,
 * database mati) selalu dibalas JSON berbahasa Indonesia, bukan halaman 500 kosong.
 */
export function aman<A extends unknown[]>(handler: (...args: A) => Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    try {
      return await handler(...args);
    } catch (err) {
      unstable_rethrow(err); // sinyal internal Next.js (prerender, redirect) diteruskan
      console.error("[api] Kesalahan tak terduga:", err);
      return json({ pesan: "Terjadi kesalahan di server. Coba lagi beberapa saat lagi." }, 500);
    }
  };
}
