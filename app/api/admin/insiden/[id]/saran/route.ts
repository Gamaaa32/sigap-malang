import { json } from "@/lib/api";
import { aksiAdmin, idDari } from "@/lib/api-admin";
import { ambilSaran } from "@/lib/queries/dispatch";

/** GET /api/admin/insiden/[id]/saran — unit tersedia dan RS ber-IGD terdekat (jarak garis lurus). */
export const GET = aksiAdmin(async ({ params }) => {
  const id = idDari(params);
  const saran = id ? await ambilSaran(id) : null;
  if (!saran) return json({ pesan: "Insiden tidak ditemukan." }, 404);
  return json(saran);
});
