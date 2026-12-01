"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Ikon, type NamaIkon } from "@/components/ui";

const MENU: { href: string; label: string; ikon: NamaIkon }[] = [
  { href: "/lapor", label: "Lapor", ikon: "tambah" },
  { href: "/laporanku", label: "Laporanku", ikon: "dokumen" },
  { href: "/", label: "Peta", ikon: "peta" },
  { href: "/akun", label: "Akun", ikon: "orang" },
];

/** Tab bar bawah warga (HP). Di layar lebar diganti MenuAtasWarga. */
export function NavWarga() {
  const path = usePathname();
  return (
    <nav
      aria-label="Menu warga"
      data-nav-warga
      className="kaca fixed inset-x-0 bottom-0 z-[1000] border-t border-black/[.07] lg:hidden"
    >
      <div className="mx-auto grid max-w-[480px] grid-cols-4 px-1 pt-1.5 pb-[calc(6px+env(safe-area-inset-bottom))]">
        {MENU.map((m) => (
          <Link key={m.href} href={m.href} aria-current={m.href === path ? "page" : undefined} className="m-tab">
            <Ikon nama={m.ikon} ukuran={24} />
            {m.label}
          </Link>
        ))}
      </div>
    </nav>
  );
}

const MENU_ATAS: { href: string; label: string; ikon: NamaIkon }[] = [
  { href: "/", label: "Peta titik rawan", ikon: "peta" },
  { href: "/lapor", label: "Lapor", ikon: "tambah" },
  { href: "/laporanku", label: "Laporanku", ikon: "dokumen" },
];

/** TabList warga di header (layar lebar). Sama di homepage dan halaman warga. */
export function MenuAtasWarga() {
  const path = usePathname();
  return (
    <nav aria-label="Navigasi utama" className="hidden h-full gap-1 lg:flex">
      {MENU_ATAS.map((m) => (
        <Link key={m.href} href={m.href} aria-current={m.href === path ? "page" : undefined} className="tab">
          <Ikon nama={m.ikon} ukuran={16} />
          {m.label}
        </Link>
      ))}
    </nav>
  );
}

/** Tab publik (belum masuk): hanya peta. */
export function MenuAtasPublik() {
  const path = usePathname();
  return (
    <nav aria-label="Navigasi utama" className="hidden h-full gap-1 sm:flex">
      <Link href="/" aria-current={path === "/" ? "page" : undefined} className="tab">
        <Ikon nama="peta" ukuran={16} />
        Peta titik rawan
      </Link>
    </nav>
  );
}
