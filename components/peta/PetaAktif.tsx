"use client";

import { useEffect, useState, type ReactNode } from "react";

/**
 * Pembungkus wajib untuk setiap <MapContainer> react-leaflet.
 *
 * Next.js 16 (cacheComponents) menyimpan halaman yang ditinggalkan dalam React <Activity> yang
 * tersembunyi: efek dibersihkan (peta Leaflet di-remove), tetapi DOM dan state tetap ada. Saat
 * halaman tampil lagi, react-leaflet memakai peta yang sudah di-remove sehingga melempar
 * "Map container is being reused by another instance" dan "reading 'appendChild'".
 *
 * Komponen ini melepas peta saat halaman disembunyikan dan memasangnya kembali dari awal
 * (elemen DOM baru) saat halaman tampil lagi.
 */
export function PetaAktif({ children }: { children: ReactNode }) {
  const [aktif, setAktif] = useState(false);

  useEffect(() => {
    // Dijadwalkan, bukan langsung, agar peta dipasang setelah halaman benar-benar tampil.
    const id = requestAnimationFrame(() => setAktif(true));
    return () => {
      cancelAnimationFrame(id);
      setAktif(false);
    };
  }, []);

  return aktif ? children : <div className="h-full w-full" aria-hidden="true" />;
}
