import { aksiAdmin } from "@/lib/api-admin";
import { buatCsv } from "@/lib/csv";
import { ambilBarisCsv, periodeLaporanDari } from "@/lib/queries/laporan-respons";

const KOLOM = [
  "insiden",
  "kecamatan",
  "kelurahan",
  "jenis_unit",
  "kode_unit",
  "instansi",
  "waktu_lapor",
  "waktu_ditugaskan",
  "waktu_tiba",
  "menit_dispatch",
  "menit_tempuh",
  "menit_total",
] as const;

/** GET /api/admin/laporan/csv?periode=30h|3b|12b — unduh data waktu respons per penugasan. */
export const GET = aksiAdmin(async ({ request }) => {
  const periode = periodeLaporanDari(new URL(request.url).searchParams.get("periode"));
  return new Response(buatCsv(KOLOM, await ambilBarisCsv(periode)), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="sigap-waktu-respons-${periode}.csv"`,
      "Cache-Control": "no-store",
    },
  });
});
