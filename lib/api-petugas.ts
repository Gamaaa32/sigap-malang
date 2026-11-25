import "server-only";
import { aman, json } from "@/lib/api";
import { originSah, requireRoleApi, type SessionUser } from "@/lib/auth";
import { pesanGalatDb } from "@/lib/galat-db";

type Konteks = { params: Promise<Record<string, string>> };
export type Petugas = SessionUser & { unit_id: number; role: "polisi" | "ambulans" };

/**
 * Pembungkus aksi petugas: cek origin, cek role polisi/ambulans di server,
 * dan terjemahkan pelanggaran aturan database menjadi 409 berbahasa Indonesia.
 */
export function aksiPetugas(
  handler: (args: { request: Request; petugas: Petugas; params: Record<string, string> }) => Promise<Response>,
) {
  return aman(async (request: Request, ctx?: Konteks) => {
    if (request.method !== "GET" && !originSah(request)) return json({ pesan: "Permintaan ditolak." }, 403);
    const akses = await requireRoleApi("polisi", "ambulans");
    if (akses.galat) return akses.galat;
    // CHECK petugas_punya_unit menjamin unit_id terisi untuk polisi dan ambulans.
    const petugas = akses.user as Petugas;
    const params = ctx ? await ctx.params : {};
    try {
      return await handler({ request, petugas, params });
    } catch (err) {
      const pesan = pesanGalatDb(err);
      if (pesan) return json({ pesan }, 409);
      throw err;
    }
  });
}
