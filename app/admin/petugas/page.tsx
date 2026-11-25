import type { Metadata } from "next";
import { Suspense } from "react";
import { KelolaAkun } from "@/components/admin/KelolaAkun";
import { KepalaMaster } from "@/components/admin/TabMaster";
import { requireRole } from "@/lib/auth";
import { ambilAkun, ambilUnitMaster } from "@/lib/queries/master";

export const metadata: Metadata = { title: "Akun petugas · SIGAP Malang" };

async function Isi() {
  const admin = await requireRole("admin");
  const [akun, unit] = await Promise.all([ambilAkun(), ambilUnitMaster()]);
  return (
    <KelolaAkun
      akun={akun}
      idSendiri={admin.id}
      unit={unit.map(({ id, kode_unit, jenis, instansi }) => ({ id, kode_unit, jenis, instansi }))}
    />
  );
}

export default function AkunPetugasAdminPage() {
  return (
    <main className="flex min-w-0 flex-col gap-5 p-4 sm:p-6">
      <KepalaMaster aktif="akun" />
      <Suspense fallback={<p className="text-redup">Memuat akun…</p>}>
        <Isi />
      </Suspense>
    </main>
  );
}
