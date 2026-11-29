import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { Suspense } from "react";
import { getSessionUser, type SessionUser } from "@/lib/auth";
import { berandaUntukRole } from "@/lib/peran";

const KELAS_AKUN =
  "inline-flex min-h-11 items-center rounded-[10px] border-[1.5px] border-white/35 px-4 text-[15px] font-bold text-permukaan no-underline hover:border-permukaan";

function TautanMasuk() {
  return (
    <Link href="/masuk" className={KELAS_AKUN}>
      Masuk
    </Link>
  );
}

/** Sudah masuk: ganti tombol Masuk dengan tautan ke halaman utama sesuai role di database. */
async function TombolAkun() {
  let user: SessionUser | null = null;
  try {
    user = await getSessionUser();
  } catch (err) {
    unstable_rethrow(err);
    console.error("[auth] Gagal membaca sesi:", err);
  }
  if (!user) return <TautanMasuk />;
  const label = user.role === "user" ? "Laporanku" : user.role === "admin" ? "Dashboard" : "Tugas saya";
  const href = user.role === "user" ? "/laporanku" : berandaUntukRole(user.role);
  return (
    <Link href={href} className={KELAS_AKUN}>
      {label}
    </Link>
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
          <nav aria-label="Menu publik" className="flex flex-auto flex-wrap gap-1">
            <Link
              href="/"
              aria-current="page"
              className="inline-flex min-h-11 items-center rounded-[10px] bg-white/12 px-3.5 text-[15px] font-bold text-permukaan no-underline"
            >
              Peta titik rawan
            </Link>
            <a
              href="#cara"
              className="inline-flex min-h-11 items-center rounded-[10px] px-3.5 text-[15px] font-semibold text-[#C9CED6] no-underline hover:text-permukaan"
            >
              Cara melapor
            </a>
          </nav>
          <div className="flex flex-wrap gap-2">
            <Suspense fallback={<TautanMasuk />}>
              <TombolAkun />
            </Suspense>
            <Link
              href="/lapor"
              className="inline-flex min-h-11 items-center gap-2 rounded-[10px] bg-kuning px-4 text-[15px] font-extrabold text-ink no-underline hover:bg-[#FFD666]"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                <path d="M12 5v14M5 12h14" />
              </svg>
              Kirim laporan
            </Link>
          </div>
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
