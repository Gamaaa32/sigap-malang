import Link from "next/link";
import { Suspense } from "react";
import { NavWarga } from "@/components/warga/NavWarga";
import { requireRole } from "@/lib/auth";

function inisial(nama: string) {
  return nama
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((k) => k[0]!.toUpperCase())
    .join("");
}

async function Avatar() {
  const user = await requireRole("user");
  return (
    <Link
      href="/akun"
      aria-label={`Akun ${user.nama}`}
      className="flex size-11 items-center justify-center rounded-full bg-[#2A303A] text-sm font-extrabold text-permukaan no-underline lg:order-last"
    >
      {inisial(user.nama)}
    </Link>
  );
}

/**
 * Kerangka halaman warga (design/screens/M-User-Lapor.dc.html). Role dicek lagi di setiap halaman.
 * Dirancang untuk HP; di layar lebar (lg) kerangka melebar agar halaman Lapor bisa dua kolom.
 */
export default function LayoutWarga({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto flex min-h-screen w-full max-w-[480px] flex-col bg-latar pb-[110px] lg:max-w-[1120px]">
      <header className="area-gelap flex flex-col gap-3.5 bg-ink px-4 pt-4 pb-[18px] text-permukaan lg:flex-row lg:items-center lg:gap-6 lg:px-6 lg:py-4">
        <div className="flex items-center justify-between lg:contents">
          <Link href="/" aria-label="SIGAP Malang, peta publik" className="inline-flex items-center gap-2 text-permukaan no-underline">
            <svg width="30" height="30" viewBox="0 0 44 44" aria-hidden="true">
              <rect x="7" y="7" width="30" height="30" rx="4" transform="rotate(45 22 22)" fill="#FFC72C" />
              <path d="M11 23h6l3-6 4 11 3-5h6" fill="none" stroke="#14181F" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span className="font-judul text-[22px] font-black [font-stretch:75%]">SIGAP</span>
          </Link>
          <Suspense fallback={<span className="size-11 rounded-full bg-[#2A303A] lg:order-last" aria-hidden="true" />}>
            <Avatar />
          </Suspense>
        </div>
        <a
          href="tel:112"
          className="flex min-h-[52px] items-center gap-3 rounded-xl bg-kuning px-3.5 text-ink no-underline lg:flex-1"
        >
          <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="flex-none">
            <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z" />
          </svg>
          <span className="flex flex-col leading-tight">
            <strong>Ada korban? Telepon 112 dulu</strong>
            <span className="text-[13px]">Laporan ini membantu koordinasi unit</span>
          </span>
        </a>
      </header>
      {children}
      <NavWarga />
    </div>
  );
}
