import Link from "next/link";

/** Kepala halaman data master dengan tab Akun petugas / Unit (route terpisah). */
export function KepalaMaster({ aktif }: { aktif: "akun" | "unit" }) {
  const tab = [
    { kunci: "akun", href: "/admin/petugas", label: "Akun petugas" },
    { kunci: "unit", href: "/admin/unit", label: "Unit" },
  ] as const;
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="flex flex-col gap-1">
        <h1 className="font-judul text-[40px] leading-none font-black uppercase [font-stretch:75%]">Unit dan petugas</h1>
        <p className="text-redup">Akun polisi, ambulans, dan admin hanya dibuat dari halaman ini.</p>
      </div>
      <nav aria-label="Data master" className="flex gap-1 rounded-xl bg-[#E7E5DD] p-1">
        {tab.map((t) => (
          <Link
            key={t.kunci}
            href={t.href}
            aria-current={aktif === t.kunci ? "page" : undefined}
            className={`inline-flex min-h-11 items-center rounded-[9px] px-4 text-[15px] font-bold no-underline ${
              aktif === t.kunci ? "bg-permukaan text-ink shadow-[0_1px_2px_rgba(20,24,31,0.12)]" : "text-redup hover:text-ink"
            }`}
          >
            {t.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}

export const kelasInputAdmin =
  "min-h-11 rounded-[10px] border-[1.5px] border-garis bg-permukaan px-3 text-[15px] font-normal text-ink";

export const CHIP_ROLE = {
  admin: "bg-ink text-kuning",
  polisi: "bg-polisi-latar text-polisi",
  ambulans: "bg-ambulans-latar text-ambulans",
} as const;

export function Galat({ pesan }: { pesan: string | null }) {
  if (!pesan) return null;
  return (
    <p role="alert" className="rounded-[10px] border-[1.5px] border-[#F4B4AE] bg-berat-latar px-3 py-2.5 text-sm text-[#7A271A]">
      {pesan}
    </p>
  );
}
