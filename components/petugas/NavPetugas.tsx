"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { Ikon, type NamaIkon } from "@/components/ui";

const MENU: { href: string; label: string; ikon: NamaIkon }[] = [
  { href: "/petugas", label: "Beranda", ikon: "rumah" },
  { href: "/petugas/tugas", label: "Tugas", ikon: "pin" },
  { href: "/petugas/riwayat", label: "Riwayat", ikon: "jam" },
  { href: "/petugas/akun", label: "Akun", ikon: "orang" },
];

/** Cadangan Web Push: halaman yang terbuka tetap disegarkan berkala. */
const INTERVAL_SEGAR_MS = 20_000;

export function NavPetugas() {
  const path = usePathname();
  const router = useRouter();

  useEffect(() => {
    const t = setInterval(() => {
      if (!document.hidden) router.refresh();
    }, INTERVAL_SEGAR_MS);
    return () => clearInterval(t);
  }, [router]);

  return (
    <nav aria-label="Menu petugas" className="kaca fixed inset-x-0 bottom-0 z-[1000] border-t border-black/[.07]">
      <div className="mx-auto grid max-w-[440px] grid-cols-4 px-1 pt-1.5 pb-[calc(6px+env(safe-area-inset-bottom))]">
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
