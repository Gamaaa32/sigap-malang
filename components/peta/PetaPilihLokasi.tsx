"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect } from "react";
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet";
import { PetaAktif } from "@/components/peta/PetaAktif";

type Props = {
  posisi: [number, number];
  bisaDiubah: boolean;
  onUbah: (lat: number, lng: number) => void;
  /** Ganti nilai ini untuk memaksa peta pindah ke posisi (mis. setelah GPS). */
  kunciPusat: number;
};

const penanda = L.divIcon({
  className: "sigap-penanda",
  iconSize: [36, 36],
  iconAnchor: [18, 34],
  html: `<svg width="36" height="36" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z" fill="#B42318" stroke="#fff" stroke-width="1.6"/><circle cx="12" cy="10" r="3" fill="#fff"/></svg>`,
});

function KlikPeta({ aktif, onUbah }: { aktif: boolean; onUbah: Props["onUbah"] }) {
  useMapEvents({
    click(e) {
      if (aktif) onUbah(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

function Pusatkan({ posisi, kunci }: { posisi: [number, number]; kunci: number }) {
  const map = useMap();
  useEffect(() => {
    map.setView(posisi, Math.max(map.getZoom(), 16), { animate: false });
    // hanya saat kunci berubah
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kunci]);
  return null;
}

function UkuranUlang({ pemicu }: { pemicu: boolean }) {
  const map = useMap();
  useEffect(() => {
    const t = setTimeout(() => map.invalidateSize(), 60);
    return () => clearTimeout(t);
  }, [map, pemicu]);
  return null;
}

export default function PetaPilihLokasi({ posisi, bisaDiubah, onUbah, kunciPusat }: Props) {
  return (
    <PetaAktif>
      <MapContainer center={posisi} zoom={16} scrollWheelZoom={false} className="h-full w-full" aria-label="Peta lokasi kejadian">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={19}
        />
        <Marker
          position={posisi}
          icon={penanda}
          draggable={bisaDiubah}
          title="Titik lokasi kejadian"
          alt="Titik lokasi kejadian"
          eventHandlers={{
            dragend(e) {
              const p = (e.target as L.Marker).getLatLng();
              onUbah(p.lat, p.lng);
            },
          }}
        />
        <KlikPeta aktif={bisaDiubah} onUbah={onUbah} />
        <Pusatkan posisi={posisi} kunci={kunciPusat} />
        <UkuranUlang pemicu={bisaDiubah} />
      </MapContainer>
    </PetaAktif>
  );
}
