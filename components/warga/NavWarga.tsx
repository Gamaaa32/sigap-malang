"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const MENU = [
  { href: "/lapor", label: "Lapor", ikon: <path d="M12 5v14M5 12h14" /> },
  {
    href: "/laporanku",
    label: "Laporanku",
    ikon: (
      <>
        <rect x="5" y="3" width="14" height="18" rx="2" />
        <path d="M9 8h6M9 12h6M9 16h4" />
      </>
    ),
  },
  {
    href: "/",
    label: "Peta",
    ikon: (
      <>
        <path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2z" />
        <path d="M9 4v14M15 6v14" />
      </>
    ),
  },
  {
    href: "/akun",
    label: "Akun",
    ikon: (
      <>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
      </>
    ),
  },
];

/** Menu bawah warga (4 item, tinggi 56 px). */
export function NavWarga() {
  const path = usePathname();
  return (
    <nav aria-label="Menu warga" className="fixed inset-x-0 bottom-0 z-[1000] border-t border-garis-lembut bg-permukaan">
      <div className="mx-auto grid max-w-[480px] grid-cols-4 lg:max-w-[640px] gap-0.5 px-2 pt-2 pb-[max(14px,env(safe-area-inset-bottom))]">
        {MENU.map((m) => {
          const aktif = m.href === path;
          return (
            <Link
              key={m.href}
              href={m.href}
              aria-current={aktif ? "page" : undefined}
              className={`flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-xl text-xs font-bold no-underline ${
                aktif ? "bg-[#FFF4D1] text-ink" : "text-redup hover:text-ink"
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
