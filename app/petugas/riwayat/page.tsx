import type { Metadata } from "next";
import { Suspense } from "react";
import { CHIP_STATUS_TUGAS, LABEL_STATUS_TUGAS, jam, tanggal } from "@/components/petugas/tema";
import { requireRole } from "@/lib/auth";
import { ambilRiwayat } from "@/lib/queries/petugas";

export const metadata: Metadata = { title: "Riwayat tugas · SIGAP Malang" };

async function Daftar() {
  const petugas = await requireRole("polisi", "ambulans");
  const riwayat = await ambilRiwayat(petugas.unit_id!);
  if (riwayat.length === 0) return <p className="rounded-2xl bg-permukaan p-4 text-redup">Belum ada tugas yang selesai.</p>;

  return (
    <ul className="flex flex-col gap-3">
      {riwayat.map((r) => (
        <li key={r.penugasan_id}>
          <article className="muncul-gulir flex flex-col gap-2 rounded-2xl bg-permukaan p-3.5" aria-labelledby={`r-${r.penugasan_id}`}>
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[13px] font-bold text-redup">
                {r.kode_insiden} · {tanggal(r.waktu_ditugaskan)}
              </span>
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-extrabold ${CHIP_STATUS_TUGAS[r.status]}`}>{LABEL_STATUS_TUGAS[r.status]}</span>
            </div>
            <strong id={`r-${r.penugasan_id}`} className="text-[15px]">
              {r.jenis_kejadian} · {r.kelurahan}
            </strong>
            <dl className="grid grid-cols-3 gap-1.5 text-[13px]">
              {[
                ["Ditugaskan", r.waktu_ditugaskan],
                ["Tiba", r.waktu_tiba],
                [r.status === "dibatalkan" ? "Dibatalkan" : "Selesai", r.waktu_selesai],
              ].map(([label, w]) => (
                <div key={String(label)} className="flex flex-col rounded-lg bg-latar px-2.5 py-1.5">
                  <dt className="text-redup">{String(label)}</dt>
                  <dd className="font-mono font-bold">{jam(w as Date | null)}</dd>
                </div>
              ))}
            </dl>
            {r.rumah_sakit && r.status === "selesai" && <span className="text-[13px] text-[#3A404A]">Diantar ke {r.rumah_sakit}.</span>}
          </article>
        </li>
      ))}
    </ul>
  );
}

export default function RiwayatPage() {
  return (
    <main className="flex flex-col gap-3 px-4 py-4">
      <h1 className="font-judul text-[32px] leading-none font-black uppercase [font-stretch:78%]">Riwayat tugas</h1>
      <Suspense fallback={<p className="text-redup">Memuat riwayat…</p>}>
        <Daftar />
      </Suspense>
    </main>
  );
}
