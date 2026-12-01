import Link from "next/link";
import { TombolKeluar } from "@/components/TombolKeluar";

export default function Forbidden() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center px-4 py-16">
      <p className="font-mono text-[13px] font-semibold text-berat">403, akses ditolak</p>
      <h1 className="t-display mt-2">
        Halaman ini bukan untuk akunmu
      </h1>
      <p className="mt-4 text-redup">
        Peran akunmu tidak punya akses ke halaman ini. Masuk dengan akun yang sesuai, atau kembali ke peta publik.
      </p>
      <div className="mt-6 flex flex-wrap items-start gap-3">
        <Link
          href="/masuk"
          className="btn btn-primer btn-44"
        >
          Ke halaman utamaku
        </Link>
        <TombolKeluar />
      </div>
    </main>
  );
}
