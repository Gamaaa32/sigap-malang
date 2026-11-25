"use client";

import { useEffect } from "react";

export default function Galat({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center px-4 py-16">
      <p className="font-mono text-sm font-bold text-berat">Terjadi kesalahan</p>
      <h1 className="mt-2 font-judul text-5xl leading-none font-black uppercase [font-stretch:75%]">
        Halaman gagal dimuat
      </h1>
      <p className="mt-4 text-redup">
        Server sedang bermasalah atau konfigurasinya belum lengkap. Coba lagi; jika tetap gagal, hubungi admin SIGAP.
      </p>
      {error.digest && <p className="mt-2 font-mono text-xs text-redup">Kode: {error.digest}</p>}
      <button
        type="button"
        onClick={reset}
        className="mt-6 min-h-11 self-start rounded-xl bg-ink px-4 font-bold text-kuning hover:bg-[#2A303B]"
      >
        Coba lagi
      </button>
    </main>
  );
}
