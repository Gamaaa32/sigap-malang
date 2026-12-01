"use client";

import { Ikon } from "@/components/ui";

/** Tombol di pojok kanan atas peta untuk menampilkan atau menyembunyikan penanda CCTV. */
export function TombolCctv({ jumlah, aktif, onUbah }: { jumlah: number; aktif: boolean; onUbah: (v: boolean) => void }) {
  if (jumlah === 0) return null;
  return (
    <button
      type="button"
      onClick={() => onUbah(!aktif)}
      aria-pressed={aktif}
      className={`absolute top-3 right-3 z-[500] inline-flex min-h-11 items-center gap-2 rounded-full px-3.5 text-xs font-semibold ${
        aktif ? "bg-ink text-white shadow-f4" : "kaca-bening text-teks"
      }`}
    >
      <Ikon nama="kamera" ukuran={16} />
      {aktif ? "Sembunyikan CCTV" : `Tampilkan CCTV (${jumlah})`}
    </button>
  );
}
