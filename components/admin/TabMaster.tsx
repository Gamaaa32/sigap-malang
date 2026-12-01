import Link from "next/link";

/** Kepala halaman data master dengan tab Akun petugas / Unit (route terpisah). */
export function KepalaMaster({ aktif }: { aktif: "akun" | "unit" }) {
  const tab = [
    { kunci: "akun", href: "/admin/petugas", label: "Akun petugas" },
    { kunci: "unit", href: "/admin/unit", label: "Unit" },
  ] as const;
  return (
    <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
      <div className="flex flex-col gap-2">
        <h1 className="t-title">Unit dan petugas</h1>
        <p className="text-redup">Akun polisi, ambulans, dan admin hanya dibuat dari halaman ini.</p>
      </div>
      <nav aria-label="Data master" className="seg flex-none">
        {tab.map((t) => (
          <Link
            key={t.kunci}
            href={t.href}
            aria-current={aktif === t.kunci ? "page" : undefined}
            className="min-h-11 hover:no-underline"
          >
            {t.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}

export const kelasInputAdmin = "input input-44 font-normal";

export const CHIP_ROLE = {
  admin: "badge-gelap",
  polisi: "badge-biru",
  ambulans: "badge-teal",
} as const;

export function Galat({ pesan }: { pesan: string | null }) {
  if (!pesan) return null;
  return (
    <p role="alert" className="pesan pesan-bahaya">
      {pesan}
    </p>
  );
}
