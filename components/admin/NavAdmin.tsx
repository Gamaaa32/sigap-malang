"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const MENU = [
  { href: "/admin", label: "Dispatch" },
  { href: "/admin/petugas", label: "Unit dan petugas" },
  { href: "/admin/laporan", label: "Laporan" },
  { href: "/", label: "Peta publik" },
];

export function NavAdmin() {
  const path = usePathname();
  return (
    <nav aria-label="Menu admin" className="flex flex-wrap gap-1 lg:flex-col">
      {MENU.map((m) => {
        const aktif = m.href === path || (m.href === "/admin/petugas" && path === "/admin/unit");
        return (
          <Link
            key={m.href}
            href={m.href}
            aria-current={aktif ? "page" : undefined}
            className={`flex min-h-11 items-center rounded-[10px] px-3 text-[15px] font-bold no-underline ${
              aktif ? "bg-kuning text-ink" : "text-[#C9CED6] hover:bg-white/8 hover:text-permukaan"
            }`}
          >
            {m.label}
          </Link>
        );
      })}
    </nav>
  );
}
