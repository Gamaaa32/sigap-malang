import { Suspense } from "react";
import { PengirimLokasi } from "@/components/petugas/LokasiUnit";
import { NavPetugas } from "@/components/petugas/NavPetugas";
import { LABEL_STATUS_UNIT, TEMA, TITIK_STATUS_UNIT } from "@/components/petugas/tema";
import { requireRole } from "@/lib/auth";
import { ambilUnit } from "@/lib/queries/petugas";

async function Header() {
  const petugas = await requireRole("polisi", "ambulans");
  const unit = await ambilUnit(petugas.unit_id!);
  if (!unit) return null;
  const tema = TEMA[unit.jenis];
  return (
    <>
      <header className={`flex flex-col gap-3 p-4 text-permukaan ${tema.header}`}>
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-2">
            <svg width="28" height="28" viewBox="0 0 44 44" aria-hidden="true">
              <rect x="7" y="7" width="30" height="30" rx="4" transform="rotate(45 22 22)" fill="#FFC72C" />
              <path d="M11 23h6l3-6 4 11 3-5h6" fill="none" stroke="#14181F" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span className="font-judul text-[22px] font-black [font-stretch:75%]">SIGAP</span>
            <span className={`rounded-md bg-permukaan px-2 py-0.5 text-[11px] font-extrabold ${tema.teks}`}>{tema.label}</span>
          </span>
          <span className="inline-flex items-center gap-2 rounded-full bg-black/25 px-3 py-1 text-sm font-bold">
            <span aria-hidden="true" className={`size-2.5 rounded-full ${TITIK_STATUS_UNIT[unit.status]}`} />
            {LABEL_STATUS_UNIT[unit.status]}
          </span>
        </div>
        <div className="flex flex-col leading-tight">
          <strong className="font-mono text-[22px]">{unit.kode_unit}</strong>
          <span className={`text-sm ${tema.teksLembut}`}>
            {petugas.nama} · {unit.instansi}
          </span>
        </div>
      </header>
      <NavPetugas jenis={unit.jenis} />
      <PengirimLokasi />
    </>
  );
}

/** Kerangka halaman petugas (design/screens/M-Ambulans*.dc.html, M-Polisi*.dc.html). Role dicek lagi di tiap halaman. */
export default function LayoutPetugas({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto flex min-h-screen w-full max-w-[480px] flex-col bg-latar pb-[110px]">
        <Suspense fallback={<div className="h-[116px] bg-ink" aria-hidden="true" />}>
          <Header />
        </Suspense>
        {children}
    </div>
  );
}
