import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { Suspense } from "react";
import { getSessionUser, type SessionUser } from "@/lib/auth";
import { berandaUntukRole } from "@/lib/peran";
import { AvatarWarga } from "@/components/warga/AvatarWarga";
import { MenuAtasPublik, MenuAtasWarga, NavWarga } from "@/components/warga/NavWarga";
import { Ikon, LogoSigap } from "@/components/ui";

/** Belum masuk (juga fallback selagi sesi dibaca). */
function AksiTamu() {
  return (
    <>
      <MenuAtasPublik />
      <span className="flex-auto" aria-hidden="true" />
      <Link href="/masuk" className="btn btn-halus btn-44 hidden sm:inline-flex">
        Masuk
      </Link>
      <Link href="/lapor" className="btn btn-primer">
        <Ikon nama="tambah" ukuran={16} />
        Kirim laporan
      </Link>
    </>
  );
}

/** Isi header sesuai sesi (role dari database). */
async function AksiHeader() {
  let user: SessionUser | null = null;
  try {
    user = await getSessionUser();
  } catch (err) {
    unstable_rethrow(err);
    console.error("[auth] Gagal membaca sesi:", err);
  }
  if (!user) return <AksiTamu />;
  if (user.role === "user") {
    return (
      <>
        <MenuAtasWarga />
        <span className="flex-auto" aria-hidden="true" />
        <a href="tel:112" className="btn btn-halus btn-44 hidden sm:inline-flex">
          <Ikon nama="telepon" ukuran={16} />
          Darurat 112
        </a>
        <AvatarWarga nama={user.nama} />
        <NavWarga />
      </>
    );
  }
  return (
    <>
      <MenuAtasPublik />
      <span className="flex-auto" aria-hidden="true" />
      <Link href={berandaUntukRole(user.role)} className="btn btn-primer">
        {user.role === "admin" ? "Dashboard" : "Tugas saya"}
      </Link>
    </>
  );
}

/** Header kaca untuk halaman publik. */
export function HeaderPublik() {
  return (
    <header className="appbar">
      <LogoSigap />
      <Suspense fallback={<AksiTamu />}>
        <AksiHeader />
      </Suspense>
    </header>
  );
}
