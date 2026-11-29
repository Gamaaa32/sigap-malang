import { Suspense } from "react";
import { redirect, unstable_rethrow } from "next/navigation";
import { PanelMerek } from "@/components/auth/PanelMerek";
import { FormAuth } from "@/components/auth/FormAuth";
import { TransisiMasukProvider } from "@/components/auth/TransisiMasuk";
import { BumiLatar } from "@/components/auth/BumiLatar";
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

export function HalamanAuth({ mode }: { mode: "masuk" | "daftar" }) {
  return (
    <TransisiMasukProvider>
      <div className="relative isolate flex min-h-screen flex-wrap bg-latar">
        <BumiLatar />
        <Suspense fallback={null}>
          <AlihkanJikaSudahMasuk />
        </Suspense>
        <PanelMerek />
        <main className="flex min-w-0 flex-[999_1_520px] items-center justify-center px-4 py-10 *:relative *:z-10 sm:px-6 sm:py-12">
          <FormAuth mode={mode} />
        </main>
      </div>
    </TransisiMasukProvider>
  );
}
