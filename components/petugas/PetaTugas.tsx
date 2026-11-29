"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect } from "react";
import { MapContainer, Marker, Polyline, TileLayer, useMap } from "react-leaflet";
import { PetaAktif } from "@/components/peta/PetaAktif";

type Props = {
  insiden: [number, number];
  unit: [number, number] | null;
  jenis: "ambulans" | "polisi";
  kodeInsiden: string;
};

const WARNA = { ambulans: "#0E7490", polisi: "#1E40AF" } as const;

function Bingkai({ titik }: { titik: [number, number][] }) {
  const map = useMap();
  useEffect(() => {
    if (titik.length > 1) map.fitBounds(L.latLngBounds(titik), { padding: [36, 36], maxZoom: 16 });
    else map.setView(titik[0]!, 16);
    // titik dibandingkan lewat nilainya
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, JSON.stringify(titik)]);
  return null;
}

export default function PetaTugas({ insiden, unit, jenis, kodeInsiden }: Props) {
  const ikonInsiden = L.divIcon({
    className: "sigap-penanda",
    iconSize: [82, 24],
    iconAnchor: [41, 12],
    html: `<span style="display:inline-block;padding:3px 7px;border-radius:6px;background:#B42318;color:#fff;font:800 12px/1.2 'JetBrains Mono',monospace;border:2px solid #fff;box-shadow:0 2px 6px rgba(20,24,31,.3)">${kodeInsiden}</span>`,
  });
  const ikonUnit = L.divIcon({
    className: "sigap-penanda",
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    html: `<span style="display:flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:50%;background:${WARNA[jenis]};border:2px solid #fff;color:#fff;font:800 13px/1 'Public Sans',sans-serif">${jenis === "ambulans" ? "A" : "P"}</span>`,
  });
  const titik = unit ? [unit, insiden] : [insiden];

  return (
    <PetaAktif>
      <MapContainer center={insiden} zoom={15} scrollWheelZoom={false} className="h-full w-full" aria-label="Peta posisi unit dan lokasi insiden">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={19}
        />
        {unit && <Polyline positions={[unit, insiden]} pathOptions={{ color: WARNA[jenis], weight: 4, dashArray: "8 6" }} />}
        {unit && <Marker position={unit} icon={ikonUnit} title="Posisi terakhir unit" alt="Posisi unit" keyboard={false} />}
        <Marker position={insiden} icon={ikonInsiden} title={`Lokasi ${kodeInsiden}`} alt={kodeInsiden} keyboard={false} />
        <Bingkai titik={titik} />
      </MapContainer>
    </PetaAktif>
  );
}
