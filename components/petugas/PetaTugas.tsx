"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect } from "react";
import { MapContainer, Marker, Polyline, TileLayer, useMap } from "react-leaflet";
import { PetaAktif } from "@/components/peta/PetaAktif";
import { LapisanCctv } from "@/components/cctv/LapisanCctv";
import type { CctvDekat } from "@/lib/queries/cctv";

type Props = {
  insiden: [number, number];
  unit: [number, number] | null;
  jenis: "ambulans" | "polisi";
  kodeInsiden: string;
  cctv: CctvDekat[];
};

const WARNA = { ambulans: "#00666D", polisi: "#0F548C" } as const;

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

export default function PetaTugas({ insiden, unit, jenis, kodeInsiden, cctv }: Props) {
  const ikonInsiden = L.divIcon({
    className: "sigap-penanda",
    iconSize: [82, 24],
    iconAnchor: [41, 12],
    html: `<span style="display:inline-block;padding:2px 6px;border-radius:4px;background:#C50F1F;color:#fff;font:600 12px/16px 'Cascadia Mono',Consolas,monospace;box-shadow:0 0 2px rgba(0,0,0,.12),0 2px 4px rgba(0,0,0,.14)">${kodeInsiden}</span>`,
  });
  const ikonUnit = L.divIcon({
    className: "sigap-penanda",
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    html: `<span style="display:flex;align-items:center;justify-content:center;width:24px;height:24px;margin:2px;border-radius:50%;background:${WARNA[jenis]};box-shadow:0 0 0 2px #fff,0 2px 4px rgba(0,0,0,.24);color:#fff;font:600 11px/1 'Segoe UI',Selawik,sans-serif">${jenis === "ambulans" ? "A" : "P"}</span>`,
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
        {unit && <Polyline positions={[unit, insiden]} pathOptions={{ color: "#1F1F1F", weight: 2.5, dashArray: "6 5" }} />}
        {unit && <Marker position={unit} icon={ikonUnit} title="Posisi terakhir unit" alt="Posisi unit" keyboard={false} />}
        <Marker position={insiden} icon={ikonInsiden} title={`Lokasi ${kodeInsiden}`} alt={kodeInsiden} keyboard={false} />
        <LapisanCctv titik={cctv.map((c) => ({ id: c.cctv_id, nama: c.nama, lat: c.lat, lng: c.lng }))} />
        <Bingkai titik={titik} />
      </MapContainer>
    </PetaAktif>
  );
}
