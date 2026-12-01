import { Suspense } from "react";
import { PengirimLokasi } from "@/components/petugas/LokasiUnit";
import { NavPetugas } from "@/components/petugas/NavPetugas";
import { BADGE_STATUS_UNIT, LABEL_STATUS_UNIT, TEMA } from "@/components/petugas/tema";
import { TandaSigap } from "@/components/ui";
import { requireRole } from "@/lib/auth";
import { ambilUnit } from "@/lib/queries/petugas";

async function Header() {
  const petugas = await requireRole("polisi", "ambulans");
  const unit = await ambilUnit(petugas.unit_id!);
  if (!unit) return null;
  const tema = TEMA[unit.jenis];
  return (
    <>
      <header className="kaca sticky top-0 z-[1000] border-b border-black/[.07] px-4 py-3">
        <div className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-2">
            <TandaSigap />
            <span className="font-semibold">SIGAP</span>
            <span className={`badge ${tema.badge}`}>{tema.label}</span>
          </span>
          <span className={`badge ${BADGE_STATUS_UNIT[unit.status]}`}>
            <span aria-hidden="true" className="size-2 rounded-full bg-current" />
            {LABEL_STATUS_UNIT[unit.status]}
          </span>
        </div>
        <div className="mt-2.5">
          <div className="font-mono text-lg leading-6 font-semibold">{unit.kode_unit}</div>
          <div className="text-xs text-redup">
            {petugas.nama}, {unit.instansi}
          </div>
        </div>
      </header>
      <NavPetugas />
      <PengirimLokasi />
    </>
  );
}

/** Kerangka halaman petugas (desain HP). Role dicek lagi di tiap halaman. */
export default function LayoutPetugas({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[440px] flex-col pb-[84px]">
      <Suspense fallback={<div className="kaca h-[88px]" aria-hidden="true" />}>
        <Header />
      </Suspense>
      {children}
    </div>
  );
}
