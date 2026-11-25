"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { TEMA, type JenisUnit } from "@/components/petugas/tema";

const MENU = [
  { href: "/petugas", label: "Beranda", ikon: <path d="M3 11 12 4l9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" /> },
  {
    href: "/petugas/tugas",
    label: "Tugas",
    ikon: (
      <>
        <path d="M12 22s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z" />
        <circle cx="12" cy="10" r="2.5" />
      </>
    ),
  },
  {
    href: "/petugas/riwayat",
    label: "Riwayat",
    ikon: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
  },
  {
    href: "/petugas/akun",
    label: "Akun",
    ikon: (
      <>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
      </>
    ),
  },
];

/** Cadangan Web Push: halaman yang terbuka tetap disegarkan berkala. */
const INTERVAL_SEGAR_MS = 20_000;

export function NavPetugas({ jenis }: { jenis: JenisUnit }) {
  const path = usePathname();
  const router = useRouter();
  const tema = TEMA[jenis];

  useEffect(() => {
    const t = setInterval(() => {
      if (!document.hidden) router.refresh();
    }, INTERVAL_SEGAR_MS);
    return () => clearInterval(t);
  }, [router]);

  return (
    <nav aria-label="Menu petugas" className="fixed inset-x-0 bottom-0 z-[1000] border-t border-garis-lembut bg-permukaan">
      <div className="mx-auto grid max-w-[480px] grid-cols-4 gap-0.5 px-2 pt-2 pb-[max(14px,env(safe-area-inset-bottom))]">
        {MENU.map((m) => {
          const aktif = m.href === path;
          return (
            <Link
              key={m.href}
              href={m.href}
              aria-current={aktif ? "page" : undefined}
              className={`flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-xl text-xs font-bold no-underline ${
                aktif ? tema.aktif : "text-redup hover:text-ink"
              }`}
            >
              <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                {m.ikon}
              </svg>
              {m.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
