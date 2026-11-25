import Link from "next/link";
import { TombolKeluar } from "@/components/TombolKeluar";

export default function Forbidden() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center px-4 py-16">
      <p className="font-mono text-sm font-bold text-berat">403 · Akses ditolak</p>
      <h1 className="mt-2 font-judul text-5xl leading-none font-black uppercase [font-stretch:75%]">
        Halaman ini bukan untuk akunmu
      </h1>
      <p className="mt-4 text-redup">
        Peran akunmu tidak punya akses ke halaman ini. Masuk dengan akun yang sesuai, atau kembali ke peta publik.
      </p>
      <div className="mt-6 flex flex-wrap items-start gap-3">
        <Link
          href="/masuk"
          className="inline-flex min-h-11 items-center rounded-xl bg-ink px-4 font-bold text-kuning no-underline hover:bg-[#2A303B]"
        >
          Ke halaman utamaku
        </Link>
        <TombolKeluar />
      </div>
    </main>
  );
}
