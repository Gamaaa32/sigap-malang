"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect, useRef } from "react";
import { MapContainer, Marker, TileLayer, useMap } from "react-leaflet";
import { PUSAT_MALANG } from "@/lib/validasi-laporan";
import { PetaAktif } from "@/components/peta/PetaAktif";

const AWAL: [number, number] = [-7.6, 111.2]; // Pulau Jawa
const ZOOM_AWAL = 6;
const ZOOM_AKHIR = 14;

const ikonDenyut = L.divIcon({
  className: "sigap-penanda",
  iconSize: [20, 20],
  iconAnchor: [10, 10],
  html: '<span class="sigap-denyut"></span>',
});

function Terbang({ mulai, onSelesai }: { mulai: boolean; onSelesai: () => void }) {
  const map = useMap();
  const selesai = useRef(onSelesai);
  useEffect(() => {
    selesai.current = onSelesai;
  });
  useEffect(() => {
    if (!mulai) return;
    let sudah = false;
    const akhiri = () => {
      if (sudah) return;
      sudah = true;
      // Jeda singkat agar Kota Malang sempat terlihat sebelum pindah halaman.
      window.setTimeout(() => selesai.current(), 450);
    };
    map.once("moveend", akhiri);
    map.flyTo(PUSAT_MALANG, ZOOM_AKHIR, { duration: 2.1, easeLinearity: 0.2 });
    const cadangan = window.setTimeout(akhiri, 3200);
    return () => {
      window.clearTimeout(cadangan);
      map.off("moveend", akhiri);
    };
  }, [map, mulai]);
  return null;
}

/** Peta yang terbang dari Pulau Jawa ke Kota Malang setelah login berhasil. */
export default function ZoomMalang({ mulai, onSelesai }: { mulai: boolean; onSelesai: () => void }) {
  return (
    <PetaAktif>
      <MapContainer
        center={AWAL}
        zoom={ZOOM_AWAL}
        zoomControl={false}
        dragging={false}
        keyboard={false}
        scrollWheelZoom={false}
        doubleClickZoom={false}
        touchZoom={false}
        boxZoom={false}
        className="h-full w-full bg-ink"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={19}
        />
        <Marker position={PUSAT_MALANG} icon={ikonDenyut} interactive={false} keyboard={false} />
        <Terbang mulai={mulai} onSelesai={onSelesai} />
      </MapContainer>
    </PetaAktif>
  );
}
