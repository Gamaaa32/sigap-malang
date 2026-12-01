"use client";

import { useEffect } from "react";

// File JavaScript milik deploy lama sudah tidak ada setelah deploy baru (deployment skew).
const POLA_CHUNK = /ChunkLoadError|Loading chunk|Failed to load chunk|dynamically imported module|Importing a module script failed/i;
const KUNCI = "sigap-muat-ulang-chunk";

function muatUlangSekali(): boolean {
  try {
    const terakhir = Number(sessionStorage.getItem(KUNCI) ?? 0);
    if (Date.now() - terakhir < 30_000) return false; // sudah dicoba barusan, jangan berulang
    sessionStorage.setItem(KUNCI, String(Date.now()));
  } catch {
    return false;
  }
  window.location.reload();
  return true;
}

export default function Galat({ error }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
    // Tab yang masih memuat versi lama: ambil versi terbaru secara otomatis.
    if (POLA_CHUNK.test(`${error.name} ${error.message}`)) muatUlangSekali();
  }, [error]);

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center px-4 py-16">
      <p className="font-mono text-[13px] font-semibold text-berat">Terjadi kesalahan</p>
      <h1 className="t-display mt-2">
        Halaman gagal dimuat
      </h1>
      <p className="mt-4 text-redup">
        Server sedang bermasalah atau konfigurasinya belum lengkap. Coba lagi; jika tetap gagal, hubungi admin SIGAP.
      </p>
      {error.digest && <p className="mt-2 font-mono text-xs text-redup">Kode: {error.digest}</p>}
      <button
        type="button"
        // Muat ulang penuh, bukan reset(): versi halaman yang lama ikut diganti.
        onClick={() => window.location.reload()}
        className="btn btn-primer btn-44 mt-6 self-start"
      >
        Coba lagi
      </button>
    </main>
  );
}
