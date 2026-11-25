import Link from "next/link";
import { Suspense } from "react";
import { NavAdmin } from "@/components/admin/NavAdmin";
import { TombolKeluar } from "@/components/TombolKeluar";
import { requireRole } from "@/lib/auth";

async function DataAdmin() {
  const admin = await requireRole("admin");
  const inisial = admin.nama
    .split(/\s+/)
    .slice(0, 2)
    .map((k) => k[0]!.toUpperCase())
    .join("");
  return (
    <div className="flex flex-col gap-3 lg:mt-auto">
      <div className="flex items-center gap-2.5">
        <span aria-hidden="true" className="flex size-9 flex-none items-center justify-center rounded-full bg-kuning text-[13px] font-extrabold text-ink">
          {inisial}
        </span>
        <span className="flex min-w-0 flex-col leading-tight">
          <strong className="truncate text-sm">{admin.nama}</strong>
          <span className="truncate font-mono text-xs text-[#C9CED6]">{admin.email}</span>
        </span>
      </div>
      <Link href="/ganti-sandi" className="inline-flex min-h-11 items-center text-sm font-bold text-[#C9CED6] hover:text-permukaan">
        Ganti kata sandi
      </Link>
      <TombolKeluar className="w-full" />
    </div>
  );
}

/** Kerangka halaman admin (design/screens/Admin-Dispatch.dc.html). Role dicek lagi di setiap halaman. */
export default function LayoutAdmin({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-latar text-[15px] lg:flex-row">
      <aside className="area-gelap flex flex-col gap-6 bg-ink px-3.5 py-5 text-permukaan lg:sticky lg:top-0 lg:h-screen lg:w-[210px] lg:flex-none">
        <Link href="/admin" aria-label="SIGAP admin, dispatch" className="inline-flex items-center gap-2.5 text-permukaan no-underline">
          <svg width="32" height="32" viewBox="0 0 44 44" aria-hidden="true">
            <rect x="7" y="7" width="30" height="30" rx="4" transform="rotate(45 22 22)" fill="#FFC72C" />
            <path d="M11 23h6l3-6 4 11 3-5h6" fill="none" stroke="#14181F" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span className="flex flex-col leading-none">
            <span className="font-judul text-[22px] font-black [font-stretch:75%]">SIGAP</span>
            <span className="text-[11px] font-bold tracking-[0.1em] text-kuning">ADMIN</span>
          </span>
        </Link>
        <NavAdmin />
        <Suspense fallback={null}>
          <DataAdmin />
        </Suspense>
      </aside>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
