"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Ikon, type NamaIkon } from "@/components/ui";

const MENU: { href: string; label: string; ikon: NamaIkon }[] = [
  { href: "/admin", label: "Dispatch", ikon: "denyut" },
  { href: "/admin/petugas", label: "Unit dan petugas", ikon: "orangBanyak" },
  { href: "/admin/laporan", label: "Laporan", ikon: "grafik" },
];

/** NavPane admin: indikator kuning di kiri item aktif. Di layar sempit tampil mendatar. */
export function NavAdmin() {
  const path = usePathname();
  return (
    <nav aria-label="Navigasi admin" className="flex gap-0.5 overflow-x-auto lg:flex-col">
      {MENU.map((m) => {
        const aktif = m.href === path || (m.href === "/admin/petugas" && path === "/admin/unit");
        return (
          <Link key={m.href} href={m.href} aria-current={aktif ? "page" : undefined} className="nav-item flex-none">
            <Ikon nama={m.ikon} />
            {m.label}
          </Link>
        );
      })}
      <span aria-hidden="true" className="mx-1 my-2 hidden h-px bg-garis-lembut lg:block" />
      <Link href="/" className="nav-item flex-none">
        <Ikon nama="peta" />
        Peta publik
      </Link>
    </nav>
  );
}

const fmt = new Intl.DateTimeFormat("id-ID", {
  weekday: "long",
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Jakarta",
});

/** Tanggal dan jam WIB di header admin, diperbarui tiap 30 detik. */
export function JamAdmin() {
  const [kini, setKini] = useState<Date | null>(null);
  useEffect(() => {
    const perbarui = () => setKini(new Date());
    perbarui();
    const t = setInterval(perbarui, 30_000);
    return () => clearInterval(t);
  }, []);
  if (!kini) return null;
  const teks = fmt.format(kini).replace(" pukul ", ", ");
  return <span className="hidden text-xs text-redup tabular-nums sm:inline">{teks} WIB</span>;
}
