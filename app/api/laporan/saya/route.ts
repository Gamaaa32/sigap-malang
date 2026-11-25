import { aman, json } from "@/lib/api";
import { requireRoleApi } from "@/lib/auth";
import { laporanMilik } from "@/lib/queries/laporan";

/** GET /api/laporan/saya — daftar laporan milik warga yang sedang masuk. */
export const GET = aman(async () => {
  const akses = await requireRoleApi("user");
  if (akses.galat) return akses.galat;
  return json({ laporan: await laporanMilik(akses.user.id) });
});
