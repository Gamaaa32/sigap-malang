import "server-only";
import { z } from "zod";
import { aman, json } from "@/lib/api";
import { originSah, requireRoleApi, type SessionUser } from "@/lib/auth";
import { pesanGalatDb } from "@/lib/galat-db";

type Konteks = { params: Promise<Record<string, string>> };

/**
 * Pembungkus aksi admin: cek origin (CSRF), cek role admin di server, dan
 * terjemahkan pelanggaran aturan database menjadi 409 berbahasa Indonesia.
 */
export function aksiAdmin(
  handler: (args: { request: Request; admin: SessionUser; params: Record<string, string> }) => Promise<Response>,
) {
  return aman(async (request: Request, ctx?: Konteks) => {
    if (request.method !== "GET" && !originSah(request)) return json({ pesan: "Permintaan ditolak." }, 403);
    const akses = await requireRoleApi("admin");
    if (akses.galat) return akses.galat;
    const params = ctx ? await ctx.params : {};
    try {
      return await handler({ request, admin: akses.user, params });
    } catch (err) {
      const pesan = pesanGalatDb(err);
      if (pesan) return json({ pesan }, 409);
      throw err;
    }
  });
}

export const skemaId = z.coerce.number().int().positive().max(2_147_483_647); // batas INT PostgreSQL

/** Membaca id numerik dari segmen route; null jika tidak valid. */
export function idDari(params: Record<string, string>, nama = "id"): number | null {
  const hasil = skemaId.safeParse(params[nama]);
  return hasil.success ? hasil.data : null;
}

/** Membaca dan memvalidasi body JSON dengan zod; galat berisi Response 400. */
export async function bacaBody<T extends z.ZodType>(
  request: Request,
  skema: T,
): Promise<{ data: z.infer<T>; galat?: never } | { data?: never; galat: Response }> {
  const hasil = skema.safeParse(await request.json().catch(() => null));
  if (!hasil.success) {
    return { galat: json({ pesan: hasil.error.issues[0]?.message ?? "Data tidak valid." }, 400) };
  }
  return { data: hasil.data };
}
