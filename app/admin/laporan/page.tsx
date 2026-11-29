import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { GrafikKecamatan, GrafikMingguan, kecamatanTerlambat, menit } from "@/components/admin/GrafikRespons";
import { PilihPeriodeLaporan } from "@/components/admin/PilihPeriodeLaporan";
import { requireRole } from "@/lib/auth";
import { ambilLaporanRespons, PERIODE_LAPORAN, periodeLaporanDari } from "@/lib/queries/laporan-respons";

export const metadata: Metadata = { title: "Laporan waktu respons · SIGAP Malang" };

type Cari = Promise<Record<string, string | string[] | undefined>>;

const fmtTgl = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Jakarta" });

function Angka({ label, nilai }: { label: string; nilai: string }) {
  return (
    <div className="flex flex-col rounded-[14px] bg-permukaan px-[18px] py-4">
      <span className="text-sm text-redup">{label}</span>
      <strong className="font-judul text-[34px] leading-[1.1] [font-stretch:85%]">{nilai}</strong>
    </div>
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
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="font-judul text-[40px] leading-none font-black uppercase [font-stretch:75%]">Laporan waktu respons</h1>
          <p className="text-redup">
            Dari view v_waktu_respons · {fmtTgl.format(ringkasan.sejak)} sampai {fmtTgl.format(ringkasan.sampai)} · Data contoh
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
            className="inline-flex min-h-11 items-center rounded-[10px] bg-ink px-4 font-bold text-kuning no-underline hover:bg-[#2A303B]"
          >
            Unduh CSV
          </a>
        </div>
      </div>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-3">
        <Angka label="Median laporan sampai unit tiba" nilai={menit(ringkasan.median_total)} />
        <Angka label="Median laporan sampai ditugaskan" nilai={menit(ringkasan.median_dispatch)} />
        <Angka label="Median waktu tempuh unit" nilai={menit(ringkasan.median_tempuh)} />
        <Angka label="Insiden terverifikasi" nilai={String(ringkasan.jumlah_insiden)} />
      </div>

      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <section aria-labelledby="per-kec" className="muncul-gulir flex min-w-0 flex-col gap-2 rounded-[18px] bg-permukaan p-5">
          <h2 id="per-kec" className="font-judul text-xl font-extrabold [font-stretch:85%]">
            {terlambat ? `${terlambat} paling lambat dijangkau` : "Median waktu respons per kecamatan"}
          </h2>
          <p className="text-sm text-redup">
            Median menit dari laporan masuk sampai unit tiba, per kecamatan, dari {ringkasan.jumlah_penugasan} penugasan. Garis
            putus-putus: acuan 15 menit (contoh, tentukan bersama narasumber).
          </p>
          <GrafikKecamatan data={kecamatan} />
        </section>

        <section aria-labelledby="mingguan" className="muncul-gulir flex min-w-0 flex-col gap-2 rounded-[18px] bg-permukaan p-5">
          <h2 id="mingguan" className="font-judul text-xl font-extrabold [font-stretch:85%]">
            Insiden per minggu
          </h2>
          <p className="text-sm text-redup">8 minggu terakhir, tanggal = hari Senin. Minggu ini: {mingguIni} insiden.</p>
          <GrafikMingguan data={mingguan} />
        </section>
      </div>

      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <section aria-labelledby="per-inst" className="muncul-gulir flex min-w-0 flex-col gap-2 rounded-[18px] bg-permukaan p-5">
          <h2 id="per-inst" className="font-judul text-xl font-extrabold [font-stretch:85%]">
            Per instansi
          </h2>
          <div className="relative max-w-full overflow-x-auto" tabIndex={0} role="region" aria-label="Tabel per instansi, geser ke samping">
            <table className="w-full min-w-[560px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-garis-lembut text-xs tracking-[0.06em] text-redup">
                  {["INSTANSI", "PENUGASAN", "MEDIAN TIBA", "TERLAMA", "DIBATALKAN"].map((k) => (
                    <th key={k} scope="col" className="py-2 pr-3 font-extrabold">
                      {k}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {instansi.map((i) => (
                  <tr key={i.instansi} className="border-b border-garis-lembut last:border-0">
                    <th scope="row" className="py-2 pr-3 font-bold">{i.instansi}</th>
                    <td className="py-2 pr-3">{i.jumlah}</td>
                    <td className="py-2 pr-3">{menit(i.median)}</td>
                    <td className="py-2 pr-3">{menit(i.terlama)}</td>
                    <td className="py-2">{i.dibatalkan}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section aria-labelledby="rawan" className="muncul-gulir flex min-w-0 flex-col gap-2 rounded-[18px] bg-permukaan p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 id="rawan" className="font-judul text-xl font-extrabold [font-stretch:85%]">
              Titik rawan
            </h2>
            <Link href="/" className="inline-flex min-h-11 items-center font-bold">
              Buka peta
            </Link>
          </div>
          {rawan.length === 0 ? (
            <p className="text-redup">Belum ada insiden pada periode ini.</p>
          ) : (
            <ol className="flex flex-col">
              {rawan.map((r) => (
                <li key={`${r.kecamatan}-${r.kelurahan}`} className="flex justify-between gap-3 border-b border-garis-lembut py-2.5 last:border-0">
                  <span>
                    <strong>{r.kelurahan}</strong> <span className="text-redup">· {r.kecamatan}</span>
                  </span>
                  <strong>{r.jumlah}</strong>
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
    <main className="flex min-w-0 flex-col gap-4 p-4 sm:p-6">
      <Suspense fallback={<p className="text-redup">Memuat laporan…</p>}>
        <Isi searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
