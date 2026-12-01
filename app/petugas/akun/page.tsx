import type { Metadata } from "next";
import { Suspense } from "react";
import { GantiSandi } from "@/components/petugas/GantiSandi";
import { TombolKeluar } from "@/components/TombolKeluar";
import { requireRole } from "@/lib/auth";
import { ambilUnit } from "@/lib/queries/petugas";

export const metadata: Metadata = { title: "Akun petugas | SIGAP Malang" };

async function Isi() {
  const petugas = await requireRole("polisi", "ambulans");
  const unit = await ambilUnit(petugas.unit_id!);
  const baris: [string, React.ReactNode][] = [
    ["Nama", <span key="n" className="font-semibold">{petugas.nama}</span>],
    ["Email", <span key="e" className="font-mono text-[13px] break-all">{petugas.email}</span>],
    ["Peran", <span key="r" className="badge">{petugas.role === "ambulans" ? "Ambulans" : "Polisi"}</span>],
    [
      "Unit",
      <span key="u">
        <span className="font-mono">{unit?.kode_unit}</span>, {unit?.instansi}
      </span>,
    ],
  ];
  return (
    <section aria-label="Data akun" className="kartu">
      <dl>
        {baris.map(([k, v]) => (
          <div key={k} className="flex items-start gap-3 border-t border-garis-lembut px-4 py-3 first:border-t-0">
            <dt className="w-16 flex-none text-redup">{k}</dt>
            <dd className="min-w-0">{v}</dd>
          </div>
        ))}
      </dl>
      <div className="flex flex-col gap-3 border-t border-garis-lembut px-4 py-4">
        <p className="text-xs text-redup">Akun petugas dibuat admin. Untuk pindah unit atau mengubah data, hubungi admin SIGAP.</p>
        <GantiSandi email={petugas.email} />
        <TombolKeluar className="w-full" />
      </div>
    </section>
  );
}

export default function AkunPetugasPage() {
  return (
    <main className="flex flex-col gap-3 p-4">
      <h1 className="t-title mt-1">Akun</h1>
      <Suspense fallback={<p className="text-redup">Memuat akun…</p>}>
        <Isi />
      </Suspense>
    </main>
  );
}
