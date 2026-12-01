import Link from "next/link";
import { Avatar } from "@/components/ui";

/** Lingkaran inisial warga, menuju halaman Akun. Area sentuh 44 px. */
export function AvatarWarga({ nama }: { nama: string }) {
  return (
    <Link
      href="/akun"
      aria-label={`Akun ${nama}`}
      title={`Akun ${nama}`}
      className="grid size-11 flex-none place-items-center rounded-full hover:no-underline"
    >
      <Avatar nama={nama} />
    </Link>
  );
}
