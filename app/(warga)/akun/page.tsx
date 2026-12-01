import type { Metadata } from "next";
import { Suspense } from "react";
import { TombolKeluar } from "@/components/TombolKeluar";
import { Avatar } from "@/components/ui";
import { requireRole } from "@/lib/auth";

export const metadata: Metadata = { title: "Akun | SIGAP Malang" };

async function Isi() {
  const user = await requireRole("user");
  const baris: [string, React.ReactNode][] = [
    ["Nama", <span key="n" className="font-semibold">{user.nama}</span>],
    ["Email", <span key="e" className="font-mono text-[13px] break-all">{user.email}</span>],
    ["Peran", <span key="p" className="badge">Warga</span>],
  ];
  return (
    <section aria-labelledby="judul-akun" className="kartu">
      <div className="flex items-center gap-3 px-5 py-4">
        <Avatar nama={user.nama} besar />
        <h2 id="judul-akun" className="t-section">
          Data akun
        </h2>
      </div>
      <dl>
        {baris.map(([k, v]) => (
          <div key={k} className="flex items-center gap-3 border-t border-garis-lembut px-5 py-3">
            <dt className="w-[120px] flex-none text-redup">{k}</dt>
            <dd className="min-w-0">{v}</dd>
          </div>
        ))}
      </dl>
      <div className="flex justify-end border-t border-garis-lembut px-5 py-4">
        <TombolKeluar />
      </div>
    </section>
  );
}

export default function AkunPage() {
  return (
    <main className="mx-auto w-full max-w-[640px]">
      <h1 className="t-display pt-5 pb-5 sm:pt-7">Akun</h1>
      <Suspense fallback={<p className="text-redup">Memuat akun…</p>}>
        <Isi />
      </Suspense>
    </main>
  );
}
