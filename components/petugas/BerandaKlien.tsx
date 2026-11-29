"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useLokasiUnit } from "@/components/petugas/LokasiUnit";
import { jam } from "@/components/petugas/tema";

/** Sakelar "Siap menerima tugas": tersedia ↔ nonaktif, terkunci selama ada tugas aktif. */
export function SakelarSiap({ status, adaTugas }: { status: "tersedia" | "bertugas" | "nonaktif"; adaTugas: boolean }) {
  const router = useRouter();
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const siap = status !== "nonaktif";
  const terkunci = adaTugas || status === "bertugas";

  async function ubah() {
    setSibuk(true);
    setGalat(null);
    try {
      const res = await fetch("/api/petugas/ketersediaan", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ siap: !siap }),
      });
      if (!res.ok) throw new Error(((await res.json().catch(() => ({}))) as { pesan?: string }).pesan ?? "Gagal mengubah.");
      router.refresh();
    } catch (err) {
      setGalat(err instanceof Error ? err.message : "Gagal mengubah.");
    } finally {
      setSibuk(false);
    }
  }

  return (
    <section aria-labelledby="judul-siap" className="muncul-gulir flex flex-col gap-2 rounded-2xl bg-permukaan p-4">
      <div className="flex items-center justify-between gap-3">
        <span className="flex flex-col leading-snug">
          <strong id="judul-siap">Siap menerima tugas</strong>
          <span className="text-[13px] text-redup">Matikan saat istirahat atau kendaraan servis</span>
        </span>
        <button
          type="button"
          role="switch"
          aria-checked={siap}
          aria-labelledby="judul-siap"
          disabled={terkunci || sibuk}
          onClick={ubah}
          className={`relative inline-flex h-11 w-[72px] flex-none items-center rounded-full p-1 transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
            siap ? "bg-tersedia" : "bg-[#C9C6BC]"
          }`}
        >
          <span className="sr-only">{siap ? "Aktif" : "Mati"}</span>
          <span
            aria-hidden="true"
            className={`size-9 rounded-full bg-permukaan shadow transition-transform ${siap ? "translate-x-7" : "translate-x-0"}`}
          />
        </button>
      </div>
      <span className="text-[13px] font-semibold text-redup">
        {terkunci ? "Tidak bisa dimatikan selama ada tugas aktif." : siap ? "Status unit: tersedia." : "Status unit: nonaktif. Admin tidak akan melihat unit ini di saran."}
      </span>
      {galat && (
        <span role="alert" className="text-sm text-berat">
          {galat}
        </span>
      )}
    </section>
  );
}

/** Status pengiriman lokasi unit dari PengirimLokasi. */
export function KartuLokasi({ terakhirDiServer }: { terakhirDiServer: string | null }) {
  const s = useLokasiUnit();
  const terakhir = s.terakhirTerkirim ?? (terakhirDiServer ? new Date(terakhirDiServer) : null);
  const baik = s.keadaan === "aktif" && !s.galat;
  let keterangan: string;
  if (s.keadaan === "ditolak") keterangan = "Izin lokasi ditolak di browser. Izinkan lokasi agar saran unit terdekat akurat.";
  else if (s.keadaan === "tidak_didukung") keterangan = "Browser ini tidak mendukung lokasi.";
  else if (s.keadaan === "gagal") keterangan = "Lokasi perangkat belum didapat.";
  else if (s.galat) keterangan = s.galat;
  else if (terakhir) keterangan = `Terakhir ${jam(terakhir)}${s.akurasi ? ` · akurasi sekitar ${s.akurasi} m` : ""}`;
  else keterangan = "Menunggu lokasi perangkat…";

  return (
    <section aria-labelledby="judul-lokasi" className="muncul-gulir flex flex-col gap-2 rounded-2xl bg-permukaan p-4">
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className={`flex size-10 flex-none items-center justify-center rounded-full ${baik ? "bg-tersedia-latar text-tersedia" : "bg-berat-latar text-berat"}`}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M12 22s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z" />
            <circle cx="12" cy="10" r="2.5" />
          </svg>
        </span>
        <span className="flex flex-col leading-snug" aria-live="polite">
          <strong id="judul-lokasi">{baik ? "Lokasi unit terkirim" : "Lokasi unit belum terkirim"}</strong>
          <span className="text-[13px] text-redup">{keterangan}</span>
        </span>
      </div>
      <p className="text-[13px] text-redup">
        Lokasi hanya terkirim selama halaman SIGAP terbuka. Biarkan halaman ini terbuka selama bertugas agar saran unit
        terdekat tetap akurat.
      </p>
    </section>
  );
}
