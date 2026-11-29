import type { Metadata } from "next";
import { Suspense } from "react";
import { TombolKeluar } from "@/components/TombolKeluar";
import { requireRole } from "@/lib/auth";

export const metadata: Metadata = { title: "Akun · SIGAP Malang" };

async function Isi() {
  const user = await requireRole("user");
  return (
    <section aria-labelledby="judul-akun" className="flex flex-col gap-4 rounded-[14px] bg-permukaan p-5">
      <h2 id="judul-akun" className="sr-only">
        Data akun
      </h2>
      <dl className="flex flex-col gap-3">
        <div>
          <dt className="text-[13px] text-redup">Nama</dt>
          <dd className="font-bold">{user.nama}</dd>
        </div>
        <div>
          <dt className="text-[13px] text-redup">Email</dt>
          <dd className="font-mono text-sm">{user.email}</dd>
        </div>
        <div>
          <dt className="text-[13px] text-redup">Peran</dt>
          <dd className="font-bold">Warga</dd>
        </div>
      </dl>
      <TombolKeluar className="w-full" />
    </section>
  );
}

export default function AkunPage() {
  return (
    <main className="flex w-full flex-col gap-3 px-4 py-5 lg:mx-auto lg:max-w-[640px]">
      <h1 className="mb-1 font-judul text-[34px] leading-none font-black uppercase [font-stretch:78%]">Akun</h1>
      <Suspense fallback={<p className="text-redup">Memuat akun…</p>}>
        <Isi />
      </Suspense>
    </main>
  );
}
