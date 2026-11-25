import type { Metadata } from "next";
import { Suspense } from "react";
import { FormLapor } from "@/components/warga/FormLapor";
import { requireRole } from "@/lib/auth";
import { daftarJenisKejadian } from "@/lib/queries/laporan";

export const metadata: Metadata = { title: "Lapor · SIGAP Malang" };

async function Isi() {
  await requireRole("user");
  const jenis = await daftarJenisKejadian();
  return <FormLapor jenis={jenis} />;
}

export default function LaporPage() {
  return (
    <Suspense fallback={<p className="px-4 py-5 text-redup">Memuat formulir…</p>}>
      <Isi />
    </Suspense>
  );
}
