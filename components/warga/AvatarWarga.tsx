import Link from "next/link";

function inisial(nama: string) {
  return nama
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((k) => k[0]!.toUpperCase())
    .join("");
}

/** Lingkaran inisial warga, menuju halaman Akun. Dipakai di header halaman warga dan homepage. */
export function AvatarWarga({ nama }: { nama: string }) {
  return (
    <Link
      href="/akun"
      aria-label={`Akun ${nama}`}
      className="flex size-11 flex-none items-center justify-center rounded-full bg-[#2A303A] text-sm font-extrabold text-permukaan no-underline"
    >
      {inisial(nama)}
    </Link>
  );
}
