import type { Metadata } from "next";
import { Suspense } from "react";
import { KelolaUnit } from "@/components/admin/KelolaUnit";
import { KepalaMaster } from "@/components/admin/TabMaster";
import { requireRole } from "@/lib/auth";
import { ambilRingkasan } from "@/lib/queries/dispatch";
import { ambilInstansi, ambilUnitMaster } from "@/lib/queries/master";

export const metadata: Metadata = { title: "Unit · SIGAP Malang" };

async function Isi() {
  await requireRole("admin");
  const [unit, instansi, { waktu_server }] = await Promise.all([ambilUnitMaster(), ambilInstansi(), ambilRingkasan()]);
  return <KelolaUnit unit={unit} instansi={instansi} waktuServer={waktu_server} />;
}

export default function UnitAdminPage() {
  return (
    <main className="flex min-w-0 flex-col gap-5 p-4 sm:p-6">
      <KepalaMaster aktif="unit" />
      <Suspense fallback={<p className="text-redup">Memuat unit…</p>}>
        <Isi />
      </Suspense>
    </main>
  );
}
