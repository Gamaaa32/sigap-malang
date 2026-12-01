import { Suspense } from "react";
import { redirect, unstable_rethrow } from "next/navigation";
import { FormAuth } from "@/components/auth/FormAuth";
import { Globe } from "@/components/auth/Globe";
import { TautanPetaPublik, TransisiMasukProvider } from "@/components/auth/TransisiMasuk";
import { Ikon, PesanDarurat } from "@/components/ui";
import { getSessionUser, type SessionUser } from "@/lib/auth";
import { berandaUntukRole } from "@/lib/peran";

/** Jika sudah masuk, langsung arahkan ke beranda sesuai role di database. */
async function AlihkanJikaSudahMasuk() {
  let user: SessionUser | null = null;
  try {
    user = await getSessionUser();
  } catch (err) {
    unstable_rethrow(err); // sinyal internal Next.js (prerender, redirect) harus diteruskan
    console.error("[auth] Gagal membaca sesi:", err);
  }
  if (user) redirect(berandaUntukRole(user.role));
  return null;
}

/** Halaman masuk/daftar: kartu kaca di depan globe yang berputar. */
export function HalamanAuth({ mode }: { mode: "masuk" | "daftar" }) {
  return (
    <TransisiMasukProvider>
      <div
        aria-hidden="true"
        className="pointer-events-none fixed top-[-48vw] left-[-25vw] z-0 aspect-square w-[150vw] opacity-75 md:top-auto md:right-[max(-14vw,-220px)] md:bottom-[-30vh] md:left-auto md:w-[min(118vh,1100px)] md:opacity-100"
      >
        <Globe start={70} tilt={-10} />
      </div>
      <Suspense fallback={null}>
        <AlihkanJikaSudahMasuk />
      </Suspense>
      <main className="relative z-[1] grid min-h-dvh place-items-center px-4 py-8">
        <div className="flex w-full max-w-[440px] flex-col gap-4">
          <FormAuth mode={mode} />
          <PesanDarurat />
          <p className="text-center">
            <TautanPetaPublik className="inline-flex min-h-11 items-center gap-1.5">
              <Ikon nama="peta" ukuran={16} />
              Lihat peta titik rawan tanpa masuk
            </TautanPetaPublik>
          </p>
        </div>
      </main>
    </TransisiMasukProvider>
  );
}
