import Link from "next/link";
import { Suspense } from "react";
import { JamAdmin, NavAdmin } from "@/components/admin/NavAdmin";
import { TombolKeluar } from "@/components/TombolKeluar";
import { Avatar, Ikon, LogoSigap } from "@/components/ui";
import { requireRole } from "@/lib/auth";

async function AvatarAdmin() {
  const admin = await requireRole("admin");
  return (
    <span title={admin.nama}>
      <Avatar nama={admin.nama} />
    </span>
  );
}

async function DataAdmin() {
  const admin = await requireRole("admin");
  return (
    <div className="flex gap-0.5 lg:mt-auto lg:flex-col">
      <div className="hidden items-center gap-2.5 px-3 py-2 lg:flex">
        <Avatar nama={admin.nama} />
        <div className="min-w-0">
          <div className="truncate font-semibold">{admin.nama}</div>
          <div className="truncate font-mono text-xs text-redup">{admin.email}</div>
        </div>
      </div>
      <Link href="/ganti-sandi" className="nav-item flex-none">
        <Ikon nama="kunci" />
        Ganti kata sandi
      </Link>
      <TombolKeluar nav ucapanUntuk={admin.nama} />
    </div>
  );
}

/** Kerangka halaman admin: header kaca, NavPane kiri, isi. Role dicek lagi di setiap halaman. */
export default function LayoutAdmin({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="appbar">
        <LogoSigap sub="Admin" href="/admin" />
        <span className="flex-auto" aria-hidden="true" />
        <JamAdmin />
        <Suspense fallback={<span className="size-8" aria-hidden="true" />}>
          <AvatarAdmin />
        </Suspense>
      </header>
      <div className="flex flex-1 flex-col lg:grid lg:grid-cols-[240px_minmax(0,1fr)]">
        <aside className="flex flex-col gap-1 overflow-x-auto border-b border-black/[.07] bg-white/45 px-2 py-2 backdrop-blur-xl backdrop-saturate-150 sm:flex-row lg:sticky lg:top-12 lg:h-[calc(100dvh-48px)] lg:flex-col lg:border-r lg:border-b-0 lg:py-3">
          <NavAdmin />
          <Suspense fallback={null}>
            <DataAdmin />
          </Suspense>
        </aside>
        <div className="min-w-0 px-4 pt-6 pb-10 lg:px-8">{children}</div>
      </div>
    </div>
  );
}
