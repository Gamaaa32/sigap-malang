"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { matikanLangganan } from "@/lib/push-klien";
import { acakKalimat, UcapanIstirahat } from "@/components/UcapanIstirahat";
import { Ikon } from "@/components/ui";

/** Tombol keluar. Jika `ucapanUntuk` diisi, ucapan terima kasih tampil setelah sesi berakhir, sebelum ke halaman masuk. */
export function TombolKeluar({ className = "", nav = false, ucapanUntuk }: { className?: string; nav?: boolean; ucapanUntuk?: string }) {
  const router = useRouter();
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const [ucapan, setUcapan] = useState<string | null>(null);

  // Next menyimpan halaman lama beserta state-nya; tanpa ini tombol tetap "Keluar…" dan ucapan muncul lagi saat login ulang.
  useEffect(
    () => () => {
      setSibuk(false);
      setUcapan(null);
    },
    [],
  );

  function keHalamanMasuk() {
    router.replace("/masuk");
    router.refresh();
  }

  async function keluar() {
    setSibuk(true);
    setGalat(null);
    try {
      // Hentikan push di perangkat ini selagi sesi masih sah; kegagalannya tidak menghalangi keluar.
      // Layanan push bisa tidak merespons, jadi ditunggu paling lama 3 detik.
      await Promise.race([
        matikanLangganan().catch(() => undefined),
        new Promise((selesai) => setTimeout(selesai, 3_000)),
      ]);
      const res = await fetch("/api/session", { method: "DELETE" });
      if (!res.ok) throw new Error();
      if (ucapanUntuk) setUcapan(acakKalimat());
      else keHalamanMasuk();
    } catch {
      setGalat("Gagal keluar. Coba lagi.");
      setSibuk(false);
    }
  }

  return (
    <span className={`inline-flex flex-col gap-1 ${className}`}>
      <button
        type="button"
        onClick={keluar}
        disabled={sibuk}
        aria-busy={sibuk}
        className={nav ? "nav-item w-full text-left" : "btn btn-44 w-full"}
      >
        <Ikon nama="keluar" ukuran={16} />
        {sibuk ? "Keluar…" : "Keluar"}
      </button>
      {galat && (
        <span role="alert" className="text-xs text-berat">
          {galat}
        </span>
      )}
      {ucapanUntuk && ucapan && <UcapanIstirahat untuk={ucapanUntuk} kalimat={ucapan} onTutup={keHalamanMasuk} />}
    </span>
  );
}
