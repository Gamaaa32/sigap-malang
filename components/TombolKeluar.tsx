"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { matikanLangganan } from "@/lib/push-klien";
import { Ikon } from "@/components/ui";

export function TombolKeluar({ className = "", nav = false }: { className?: string; nav?: boolean }) {
  const router = useRouter();
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);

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
      router.replace("/masuk");
      router.refresh();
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
    </span>
  );
}
