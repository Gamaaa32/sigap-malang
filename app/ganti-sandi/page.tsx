import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { GantiSandiHalaman } from "@/components/GantiSandiHalaman";
import { Logo } from "@/components/Logo";
import { TombolKeluar } from "@/components/TombolKeluar";
import { getSessionUser } from "@/lib/auth";
import { berandaUntukRole } from "@/lib/peran";

export const metadata: Metadata = { title: "Ganti kata sandi · SIGAP Malang" };

// Memakai getSessionUser, bukan requireRole: requireRole mengarahkan akun bersandi sementara ke halaman ini.
async function Isi() {
  const user = await getSessionUser();
  if (!user) redirect("/masuk");
  if (user.role === "user") redirect(berandaUntukRole(user.role));

  return (
    <section className="flex flex-col gap-4 rounded-2xl bg-permukaan p-5">
      <div className="flex flex-col gap-1.5">
        <h1 className="font-judul text-[32px] leading-none font-black uppercase [font-stretch:78%]">Ganti kata sandi</h1>
        <p className="text-redup">
          {user.wajib_ganti_sandi
            ? "Kamu masih memakai kata sandi sementara. Buat kata sandi sendiri sebelum memakai SIGAP."
            : "Setelah diganti, sesi di perangkat lain berakhir."}
        </p>
        <span className="font-mono text-sm break-all">{user.email}</span>
      </div>
      <GantiSandiHalaman email={user.email} sementara={user.wajib_ganti_sandi} />
      {user.wajib_ganti_sandi ? (
        <TombolKeluar className="w-full" />
      ) : (
        <Link href={berandaUntukRole(user.role)} className="flex min-h-11 items-center justify-center font-bold">
          Kembali
        </Link>
      )}
    </section>
  );
}

export default function GantiSandiPage() {
  return (
    <div className="flex min-h-screen flex-col bg-latar">
      <header className="area-gelap bg-ink px-4 py-4">
        <Logo />
      </header>
      <main className="mx-auto w-full max-w-[460px] flex-1 px-4 py-6">
        <Suspense fallback={<p className="text-redup">Memeriksa akun…</p>}>
          <Isi />
        </Suspense>
      </main>
    </div>
  );
}
