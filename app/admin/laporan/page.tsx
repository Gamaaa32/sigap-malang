import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { GrafikKecamatan, GrafikMingguan, kecamatanTerlambat, menit } from "@/components/admin/GrafikRespons";
import { PilihPeriodeLaporan } from "@/components/admin/PilihPeriodeLaporan";
import { Ikon } from "@/components/ui";
import { requireRole } from "@/lib/auth";
import { ambilLaporanRespons, PERIODE_LAPORAN, periodeLaporanDari } from "@/lib/queries/laporan-respons";

export const metadata: Metadata = { title: "Laporan waktu respons | SIGAP Malang" };

type Cari = Promise<Record<string, string | string[] | undefined>>;

const fmtTgl = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Jakarta" });

function Ringkasan({ isi }: { isi: [string, string][] }) {
  return (
    <section aria-label="Ringkasan" className="kartu grid grid-cols-2 lg:grid-cols-4">
      {isi.map(([k, v], i) => (
        <div
          key={k}
          className={`px-4 py-3.5 ${i % 2 ? "border-l border-garis-lembut" : ""} ${i >= 2 ? "border-t border-garis-lembut lg:border-t-0" : ""} ${i === 2 ? "lg:border-l" : ""}`}
        >
          <div className="stat-k">{k}</div>
          <div className="stat-v">{v}</div>
        </div>
      ))}
    </section>
  );
}

async function Isi({ searchParams }: { searchParams: Cari }) {
  await requireRole("admin");
  const periode = periodeLaporanDari((await searchParams).periode);
  const { ringkasan, kecamatan, instansi, mingguan, rawan } = await ambilLaporanRespons(periode);
  const terlambat = kecamatanTerlambat(kecamatan);
  const mingguIni = mingguan.at(-1)?.jumlah ?? 0;

  return (
    <>
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
        <div className="flex flex-col gap-2">
          <h1 className="t-title">Laporan waktu respons</h1>
          <p className="text-redup">
            {fmtTgl.format(ringkasan.sejak)} sampai {fmtTgl.format(ringkasan.sampai)}, dari view v_waktu_respons (data contoh)
          </p>
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <PilihPeriodeLaporan
            nilai={periode}
            opsi={Object.entries(PERIODE_LAPORAN).map(([nilai, { label }]) => ({ nilai, label }))}
          />
          <a
            href={`/api/admin/laporan/csv?periode=${periode}`}
            download
            className="btn btn-primer btn-44"
          >
            <Ikon nama="unduh" ukuran={16} />
            Unduh CSV
          </a>
        </div>
      </div>

      <Ringkasan
        isi={[
          ["Median laporan sampai unit tiba", menit(ringkasan.median_total)],
          ["Median laporan sampai ditugaskan", menit(ringkasan.median_dispatch)],
          ["Median waktu tempuh unit", menit(ringkasan.median_tempuh)],
          ["Insiden terverifikasi", String(ringkasan.jumlah_insiden)],
        ]}
      />

      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <section aria-labelledby="per-kec" className="kartu muncul-gulir flex min-w-0 flex-col gap-2 px-5 py-4">
          <h2 id="per-kec" className="t-section">
            {terlambat ? `${terlambat} paling lambat dijangkau` : "Median waktu respons per kecamatan"}
          </h2>
          <p className="text-redup">
            Median menit dari laporan masuk sampai unit tiba, per kecamatan, dari {ringkasan.jumlah_penugasan} penugasan. Garis
            putus-putus: acuan 15 menit (contoh, tentukan bersama narasumber).
          </p>
          <GrafikKecamatan data={kecamatan} />
        </section>

        <section aria-labelledby="mingguan" className="kartu muncul-gulir flex min-w-0 flex-col gap-2 px-5 py-4">
          <h2 id="mingguan" className="t-section">
            Insiden per minggu
          </h2>
          <p className="text-redup">8 minggu terakhir, tanggal = hari Senin. Minggu ini: {mingguIni} insiden.</p>
          <GrafikMingguan data={mingguan} />
        </section>
      </div>

      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <section aria-labelledby="per-inst" className="kartu muncul-gulir flex min-w-0 flex-col gap-2 px-5 py-4">
          <h2 id="per-inst" className="t-section">
            Per instansi
          </h2>
          <div className="relative max-w-full overflow-x-auto" tabIndex={0} role="region" aria-label="Tabel per instansi, geser ke samping">
            <table className="tabel min-w-[600px]">
              <thead>
                <tr>
                  {["Instansi", "Penugasan", "Median tiba", "Terlama", "Dibatalkan"].map((k) => (
                    <th key={k} scope="col">
                      {k}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {instansi.map((i) => (
                  <tr key={i.instansi}>
                    <th scope="row" className="text-sm! font-semibold! text-teks! whitespace-normal!">{i.instansi}</th>
                    <td className="tabular-nums">{i.jumlah}</td>
                    <td className="whitespace-nowrap tabular-nums">{menit(i.median)}</td>
                    <td className="whitespace-nowrap tabular-nums">{menit(i.terlama)}</td>
                    <td className="tabular-nums">{i.dibatalkan}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section aria-labelledby="rawan" className="kartu muncul-gulir flex min-w-0 flex-col gap-2 px-5 py-4">
          <div className="flex items-center justify-between gap-2">
            <h2 id="rawan" className="t-section">
              Titik rawan
            </h2>
            <Link href="/" className="inline-flex min-h-11 items-center text-xs">
              Buka peta
            </Link>
          </div>
          {rawan.length === 0 ? (
            <p className="text-redup">Belum ada insiden pada periode ini.</p>
          ) : (
            <ol className="flex flex-col">
              {rawan.map((r) => (
                <li key={`${r.kecamatan}-${r.kelurahan}`} className="flex items-center justify-between gap-3 border-b border-garis-lembut py-2.5 last:border-0">
                  <span>
                    <span className="block font-semibold">{r.kelurahan}</span>
                    <span className="text-xs text-redup">Kec. {r.kecamatan}</span>
                  </span>
                  <span className="font-semibold tabular-nums">{r.jumlah}</span>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </>
  );
}

export default function LaporanAdminPage({ searchParams }: { searchParams: Cari }) {
  return (
    <main className="flex min-w-0 flex-col gap-4">
      <Suspense fallback={<p className="text-redup">Memuat laporan…</p>}>
        <Isi searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
