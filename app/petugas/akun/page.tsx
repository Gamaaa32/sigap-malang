import type { Metadata } from "next";
import { Suspense } from "react";
import { GantiSandi } from "@/components/petugas/GantiSandi";
import { TombolKeluar } from "@/components/TombolKeluar";
import { requireRole } from "@/lib/auth";
import { ambilUnit } from "@/lib/queries/petugas";

export const metadata: Metadata = { title: "Akun petugas · SIGAP Malang" };

async function Isi() {
  const petugas = await requireRole("polisi", "ambulans");
  const unit = await ambilUnit(petugas.unit_id!);
  return (
    <section aria-label="Data akun" className="flex flex-col gap-4 rounded-2xl bg-permukaan p-4">
      <dl className="grid grid-cols-[80px_minmax(0,1fr)] gap-x-3 gap-y-2.5 text-[15px]">
        <dt className="text-redup">Nama</dt>
        <dd className="font-bold">{petugas.nama}</dd>
        <dt className="text-redup">Email</dt>
        <dd className="font-mono text-sm break-all">{petugas.email}</dd>
        <dt className="text-redup">Role</dt>
        <dd className="font-bold">{petugas.role === "ambulans" ? "Ambulans" : "Polisi"}</dd>
        <dt className="text-redup">Unit</dt>
        <dd className="font-bold">
          <span className="font-mono">{unit?.kode_unit}</span> · {unit?.instansi}
        </dd>
      </dl>
      <p className="text-[13px] text-redup">Akun petugas dibuat admin. Untuk pindah unit atau mengubah data, hubungi admin SIGAP.</p>
      <GantiSandi email={petugas.email} />
      <TombolKeluar className="w-full" />
    </section>
  );
}

export default function AkunPetugasPage() {
  return (
    <main className="flex flex-col gap-3 px-4 py-4">
      <h1 className="font-judul text-[32px] leading-none font-black uppercase [font-stretch:78%]">Akun</h1>
      <Suspense fallback={<p className="text-redup">Memuat akun…</p>}>
        <Isi />
      </Suspense>
    </main>
  );
}
