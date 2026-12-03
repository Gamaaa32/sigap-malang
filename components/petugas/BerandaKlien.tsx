"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useLokasiUnit } from "@/components/petugas/LokasiUnit";
import { jam } from "@/components/petugas/tema";
import { Ikon } from "@/components/ui";
import { acakKalimat, UcapanIstirahat } from "@/components/UcapanIstirahat";

/** Sakelar "Siap menerima tugas": tersedia ↔ nonaktif, terkunci selama ada tugas aktif. */
export function SakelarSiap({
  nama,
  status,
  adaTugas,
}: {
  nama: string;
  status: "tersedia" | "bertugas" | "nonaktif";
  adaTugas: boolean;
}) {
  const router = useRouter();
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const [ucapan, setUcapan] = useState<string | null>(null);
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
      if (siap) setUcapan(acakKalimat());
      router.refresh();
    } catch (err) {
      setGalat(err instanceof Error ? err.message : "Gagal mengubah.");
    } finally {
      setSibuk(false);
    }
  }

  return (
    <section aria-labelledby="judul-siap" className="kartu muncul-gulir">
      <div className="flex items-center gap-3 px-4 pt-3.5 pb-2">
        <div className="min-w-0 flex-1">
          <h2 id="judul-siap" className="font-semibold">
            Siap menerima tugas
          </h2>
          <p className="text-xs text-redup">Matikan saat istirahat atau kendaraan servis</p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={siap}
          aria-labelledby="judul-siap"
          disabled={terkunci || sibuk}
          onClick={ubah}
          className="grid h-11 w-12 flex-none place-items-center disabled:cursor-not-allowed disabled:opacity-50"
        >
          <span className="sr-only">{siap ? "Aktif" : "Mati"}</span>
          <span
            aria-hidden="true"
            className={`relative block h-5 w-10 rounded-full ${siap ? "bg-ink" : "border border-redup bg-permukaan"}`}
          >
            <span
              className={`absolute top-1/2 size-3 -translate-y-1/2 rounded-full ${siap ? "right-1 bg-permukaan" : "left-[3px] bg-redup"}`}
            />
          </span>
        </button>
      </div>
      <p className="px-4 pb-3.5 text-xs text-redup">
        {terkunci ? "Tidak bisa dimatikan selama ada tugas aktif." : siap ? "Status unit: tersedia." : "Status unit: nonaktif. Admin tidak akan melihat unit ini di saran."}
      </p>
      {galat && (
        <p role="alert" className="px-4 pb-3.5 text-xs text-berat">
          {galat}
        </p>
      )}
      {ucapan && <UcapanIstirahat untuk={nama} kalimat={ucapan} onTutup={() => setUcapan(null)} />}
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
  else if (terakhir) keterangan = `Terakhir ${jam(terakhir)}${s.akurasi ? `, akurasi sekitar ${s.akurasi} m` : ""}`;
  else keterangan = "Menunggu lokasi perangkat…";

  return (
    <section aria-labelledby="judul-lokasi" className="flex items-start gap-3 px-4 py-3">
      <Ikon nama="pin" className="mt-px" />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5" aria-live="polite">
        <div className="flex items-center justify-between gap-2">
          <h2 id="judul-lokasi" className="font-semibold">
            Lokasi unit
          </h2>
          <span className={`badge ${baik ? "badge-ok" : "badge-bahaya"}`}>{baik ? "Terkirim" : "Belum terkirim"}</span>
        </div>
        <p className="text-xs text-redup">{keterangan}</p>
        <p className="text-xs text-redup">
          Lokasi hanya terkirim selama SIGAP terbuka. Biarkan halaman ini terbuka selama bertugas agar saran unit terdekat tetap akurat.
        </p>
      </div>
    </section>
  );
}
