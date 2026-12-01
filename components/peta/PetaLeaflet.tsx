"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect, useMemo } from "react";
import { MapContainer, Marker, TileLayer, useMap } from "react-leaflet";
import { tingkatRawan } from "@/components/peta/tingkat";
import { PUSAT_MALANG } from "@/lib/validasi-laporan";
import type { TitikRawan } from "@/lib/queries/titik-rawan";
import { PetaAktif } from "@/components/peta/PetaAktif";
import { LapisanCctv } from "@/components/cctv/LapisanCctv";
import type { Cctv } from "@/lib/queries/cctv";

type Props = {
  titik: TitikRawan[];
  terpilih: number | null;
  onPilih: (wilayahId: number) => void;
  cctv?: Cctv[];
};

function ikon(t: TitikRawan, maks: number, dipilih: boolean) {
  const d = Math.round(28 + (t.jumlah_insiden / Math.max(maks, 1)) * 16);
  const { warna } = tingkatRawan(t.jumlah_insiden);
  const bayangan = dipilih
    ? "box-shadow:0 0 0 2px #fff,0 0 0 5px #F2B705,0 2px 4px rgba(0,0,0,.24);"
    : "box-shadow:0 0 0 2px #fff,0 2px 4px rgba(0,0,0,.24);";
  return L.divIcon({
    className: "sigap-penanda",
    iconSize: [d, d],
    iconAnchor: [d / 2, d / 2],
    html: `<span style="display:flex;align-items:center;justify-content:center;width:${d}px;height:${d}px;border-radius:50%;background:${warna};color:#fff;font:600 12px/1 'Segoe UI',Selawik,system-ui,sans-serif;${bayangan}">${t.jumlah_insiden}</span>`,
  });
}

/** Geser peta ke kelurahan yang dipilih dari daftar peringkat. */
function IkutiPilihan({ titik, terpilih }: { titik: TitikRawan[]; terpilih: number | null }) {
  const map = useMap();
  useEffect(() => {
    const t = titik.find((x) => x.wilayah_id === terpilih);
    if (!t) return;
    const halus = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    map.panTo([t.lat, t.lng], { animate: halus });
  }, [map, titik, terpilih]);
  return null;
}

export default function PetaLeaflet({ titik, terpilih, onPilih, cctv = [] }: Props) {
  const maks = useMemo(() => Math.max(1, ...titik.map((t) => t.jumlah_insiden)), [titik]);

  return (
    <PetaAktif>
      <MapContainer
        center={PUSAT_MALANG}
        zoom={13}
        minZoom={11}
        scrollWheelZoom={false}
        className="h-full w-full"
        aria-label="Peta titik rawan kecelakaan Kota Malang"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={19}
        />
        {titik.map((t) => {
          const tk = tingkatRawan(t.jumlah_insiden);
          return (
            <Marker
              key={t.wilayah_id}
              position={[t.lat, t.lng]}
              icon={ikon(t, maks, t.wilayah_id === terpilih)}
              title={`${t.kelurahan}, ${t.jumlah_insiden} insiden, tingkat ${tk.label.toLowerCase()}`}
              alt={`${t.kelurahan}, ${t.jumlah_insiden} insiden`}
              zIndexOffset={t.wilayah_id === terpilih ? 1000 : 0}
              eventHandlers={{ click: () => onPilih(t.wilayah_id) }}
              keyboard
            />
          );
        })}
        <LapisanCctv titik={cctv} />
        <IkutiPilihan titik={titik} terpilih={terpilih} />
      </MapContainer>
    </PetaAktif>
  );
}
