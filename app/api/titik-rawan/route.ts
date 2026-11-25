import { aman, json } from "@/lib/api";
import { ambilTitikRawan, periodeDari } from "@/lib/queries/titik-rawan";

/** GET /api/titik-rawan?periode=30h|12b — data peta publik, tanpa data pelapor. */
export const GET = aman(async (request: Request) => {
  const periode = periodeDari(new URL(request.url).searchParams.get("periode"));
  return json(await ambilTitikRawan(periode));
});
