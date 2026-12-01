import type { Metadata } from "next";
import { Suspense } from "react";
import { CHIP_STATUS_TUGAS, LABEL_STATUS_TUGAS, jam, tanggal } from "@/components/petugas/tema";
import { requireRole } from "@/lib/auth";
import { ambilRiwayat } from "@/lib/queries/petugas";

export const metadata: Metadata = { title: "Riwayat tugas | SIGAP Malang" };

async function Daftar() {
  const petugas = await requireRole("polisi", "ambulans");
  const riwayat = await ambilRiwayat(petugas.unit_id!);
  if (riwayat.length === 0) return <p className="kartu px-5 py-4 text-redup">Belum ada tugas yang selesai.</p>;

  return (
    <>
      <ul className="flex flex-col gap-3">
        {riwayat.map((r) => (
          <li key={r.penugasan_id}>
            <article className="kartu muncul-gulir flex flex-col gap-2 px-5 py-4" aria-labelledby={`r-${r.penugasan_id}`}>
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[13px] text-redup">
                  {r.kode_insiden}, {tanggal(r.waktu_ditugaskan)}
                </span>
                <span className={`badge ${CHIP_STATUS_TUGAS[r.status]}`}>{LABEL_STATUS_TUGAS[r.status]}</span>
              </div>
              <h2 id={`r-${r.penugasan_id}`} className="font-semibold">
                {r.jenis_kejadian}, {r.kelurahan}
              </h2>
              <dl className="mt-1 grid grid-cols-3 divide-x divide-garis-lembut rounded-md border border-garis-lembut">
                {[
                  ["Ditugaskan", r.waktu_ditugaskan],
                  ["Tiba", r.waktu_tiba],
                  [r.status === "dibatalkan" ? "Dibatalkan" : "Selesai", r.waktu_selesai],
                ].map(([label, w]) => (
                  <div key={String(label)} className="px-2.5 py-2">
                    <dt className="text-xs text-redup">{String(label)}</dt>
                    <dd className={w ? "font-mono font-semibold" : "text-redup"}>{w ? jam(w as Date) : "belum"}</dd>
                  </div>
                ))}
              </dl>
              {r.rumah_sakit && r.status === "selesai" && <p className="text-xs text-redup">Diantar ke {r.rumah_sakit}.</p>}
            </article>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-center text-xs text-redup">Hanya tugas yang sudah selesai yang tampil di sini.</p>
    </>
  );
}

export default function RiwayatPage() {
  return (
    <main className="flex flex-col gap-3 p-4">
      <h1 className="t-title mt-1">Riwayat tugas</h1>
      <Suspense fallback={<p className="text-redup">Memuat riwayat…</p>}>
        <Daftar />
      </Suspense>
    </main>
  );
}
