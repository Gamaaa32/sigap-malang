import { Suspense } from "react";
import { AvatarWarga } from "@/components/warga/AvatarWarga";
import { MenuAtasWarga, NavWarga } from "@/components/warga/NavWarga";
import { Footer, Ikon, LogoSigap } from "@/components/ui";
import { requireRole } from "@/lib/auth";

async function Avatar() {
  const user = await requireRole("user");
  return <AvatarWarga nama={user.nama} />;
}

/**
 * Kerangka halaman warga. Role dicek lagi di setiap halaman.
 * HP: tab bar bawah. Layar lebar: TabList di header, sama dengan homepage.
 */
export default function LayoutWarga({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen w-full flex-col">
      <header className="appbar">
        <LogoSigap />
        <MenuAtasWarga />
        <span className="flex-auto" aria-hidden="true" />
        <a href="tel:112" className="btn btn-halus btn-44">
          <Ikon nama="telepon" ukuran={16} />
          <span className="hidden sm:inline">Darurat</span> 112
        </a>
        <Suspense fallback={<span className="block size-11" aria-hidden="true" />}>
          <Avatar />
        </Suspense>
      </header>
      <div className="mx-auto w-full max-w-[1080px] flex-1 px-4 sm:px-6">{children}</div>
      <Footer />
      <NavWarga />
    </div>
  );
}
