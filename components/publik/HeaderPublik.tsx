import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { Suspense } from "react";
import { getSessionUser, type SessionUser } from "@/lib/auth";
import { berandaUntukRole } from "@/lib/peran";
import { AvatarWarga } from "@/components/warga/AvatarWarga";
import { MenuAtasWarga, NavWarga } from "@/components/warga/NavWarga";

const KELAS_AKUN =
  "inline-flex min-h-11 items-center rounded-[10px] border-[1.5px] border-white/35 px-4 text-[15px] font-bold text-permukaan no-underline hover:border-permukaan";

function TombolKirim() {
  return (
    <Link
      href="/lapor"
      className="inline-flex min-h-11 items-center gap-2 rounded-[10px] bg-kuning px-4 text-[15px] font-extrabold text-ink no-underline hover:bg-[#FFD666]"
    >
      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
        <path d="M12 5v14M5 12h14" />
      </svg>
      Kirim laporan
    </Link>
  );
}

/** Belum masuk (juga fallback selagi sesi dibaca): tombol Masuk dan Kirim laporan. */
function AksiTamu() {
  return (
    <>
      <span className="flex-auto" aria-hidden="true" />
      <div className="flex flex-wrap gap-2">
        <Link href="/masuk" className={KELAS_AKUN}>
          Masuk
        </Link>
        <TombolKirim />
      </div>
    </>
  );
}

/**
 * Isi header sesuai sesi (role dari database).
 * Warga: menu yang sama dengan halaman warga (menu atas di desktop, menu bawah di HP) dan avatar.
 * Admin/petugas: tautan ke halaman mereka.
 */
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
        <AvatarWarga nama={user.nama} />
        <NavWarga />
      </>
    );
  }
  return (
    <>
      <span className="flex-auto" aria-hidden="true" />
      <Link href={berandaUntukRole(user.role)} className={KELAS_AKUN}>
        {user.role === "admin" ? "Dashboard" : "Tugas saya"}
      </Link>
    </>
  );
}

function LogoKecil() {
  return (
    <Link href="/" aria-label="SIGAP Malang, beranda" className="inline-flex items-center gap-2.5 text-permukaan no-underline">
      <svg width="34" height="34" viewBox="0 0 44 44" aria-hidden="true">
        <rect x="7" y="7" width="30" height="30" rx="4" transform="rotate(45 22 22)" fill="#FFC72C" />
        <path d="M11 23h6l3-6 4 11 3-5h6" fill="none" stroke="#14181F" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className="font-judul text-2xl font-black tracking-[0.02em] [font-stretch:75%]">SIGAP</span>
    </Link>
  );
}

/** Header + banner 112 untuk halaman publik (design/screens/Publik-Peta.dc.html). */
export function HeaderPublik() {
  return (
    <>
      <header className="area-gelap bg-ink px-4 py-3.5 text-permukaan sm:px-6">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center gap-x-6 gap-y-3">
          <LogoKecil />
          <Suspense fallback={<AksiTamu />}>
            <AksiHeader />
          </Suspense>
        </div>
      </header>
      <div role="note" className="bg-kuning px-4 py-2.5 text-ink sm:px-6">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center gap-x-4 gap-y-1.5 text-[15px]">
          <strong>
            Ada korban dan butuh pertolongan sekarang? <a href="tel:112" className="text-ink underline">Telepon 112.</a>
          </strong>
          <span>Laporan di SIGAP diverifikasi operator dan tidak menggantikan panggilan darurat.</span>
        </div>
      </div>
    </>
  );
}
