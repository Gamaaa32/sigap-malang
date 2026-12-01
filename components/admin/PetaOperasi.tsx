"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { MapContainer, Marker, TileLayer } from "react-leaflet";
import { LapisanCctv } from "@/components/cctv/LapisanCctv";
import type { Cctv, InsidenBerjalan, LaporanAntre, RumahSakit, UnitPeta } from "@/lib/queries/dispatch";
import { PUSAT_MALANG } from "@/lib/validasi-laporan";
import { PetaAktif } from "@/components/peta/PetaAktif";

type Props = {
  laporan: LaporanAntre[];
  insiden: InsidenBerjalan[];
  unit: UnitPeta[];
  rumahSakit: RumahSakit[];
  cctv: Cctv[];
  tampilCctv: boolean;
  terpilih: { jenis: "laporan" | "insiden"; id: number } | null;
  onPilihLaporan: (id: number) => void;
  onPilihInsiden: (id: number) => void;
};

const ikonDiv = (html: string, w: number, h: number) =>
  L.divIcon({ className: "sigap-penanda", html, iconSize: [w, h], iconAnchor: [w / 2, h / 2] });

const cincin = "box-shadow:0 0 0 2px #fff,0 0 0 5px #F2B705;";

function ikonLaporan(dipilih: boolean) {
  return ikonDiv(
    `<span style="display:block;width:16px;height:16px;margin:5px;transform:rotate(45deg);background:#F2B705;border:2px solid #1F1F1F;border-radius:2px;${dipilih ? cincin : "box-shadow:0 2px 4px rgba(0,0,0,.24);"}"></span>`,
    26,
    26,
  );
}

function ikonInsiden(kode: string, dipilih: boolean) {
  return ikonDiv(
    `<span style="display:inline-block;padding:2px 6px;border-radius:4px;background:#C50F1F;color:#fff;font:600 12px/16px 'Cascadia Mono',Consolas,monospace;white-space:nowrap;${dipilih ? cincin : "box-shadow:0 0 2px rgba(0,0,0,.12),0 2px 4px rgba(0,0,0,.14);"}">${kode}</span>`,
    82,
    24,
  );
}

function ikonUnit(u: UnitPeta) {
  const bg = u.status === "bertugas" ? "#616161" : u.jenis === "ambulans" ? "#00666D" : "#0F548C";
  return ikonDiv(
    `<span style="display:flex;align-items:center;justify-content:center;width:24px;height:24px;margin:1px;border-radius:50%;background:${bg};color:#fff;font:600 11px/1 'Segoe UI',Selawik,sans-serif;box-shadow:0 0 0 2px #fff,0 2px 4px rgba(0,0,0,.24)">${u.jenis === "ambulans" ? "A" : "P"}</span>`,
    26,
    26,
  );
}

const ikonRs = ikonDiv(
  `<span style="display:flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:4px;background:#fff;border:1.5px solid #C50F1F;color:#C50F1F;font:700 15px/1 sans-serif;box-shadow:0 2px 4px rgba(0,0,0,.18)">+</span>`,
  22,
  22,
);

export default function PetaOperasi({ laporan, insiden, unit, rumahSakit, cctv, tampilCctv, terpilih, onPilihLaporan, onPilihInsiden }: Props) {
  return (
    <PetaAktif>
      <MapContainer center={PUSAT_MALANG} zoom={13} scrollWheelZoom={false} className="h-full w-full" aria-label="Peta operasi">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={19}
        />
        {rumahSakit.map((r) => (
          <Marker key={`rs-${r.id}`} position={[r.lat, r.lng]} icon={ikonRs} title={`Rumah sakit: ${r.nama}`} alt={r.nama} keyboard={false} />
        ))}
        {tampilCctv && <LapisanCctv titik={cctv} />}
        {unit.map((u) => (
          <Marker
            key={`u-${u.id}`}
            position={[u.lat, u.lng]}
            icon={ikonUnit(u)}
            title={`${u.kode_unit} (${u.jenis}, ${u.status})`}
            alt={u.kode_unit}
            keyboard={false}
          />
        ))}
        {insiden.map((i) => (
          <Marker
            key={`i-${i.id}`}
            position={[i.lat, i.lng]}
            icon={ikonInsiden(i.kode, terpilih?.jenis === "insiden" && terpilih.id === i.id)}
            title={`${i.kode}: ${i.jenis}, ${i.status}`}
            alt={i.kode}
            zIndexOffset={500}
            eventHandlers={{ click: () => onPilihInsiden(i.id) }}
          />
        ))}
        {laporan.map((l) => (
          <Marker
            key={`l-${l.id}`}
            position={[l.lat, l.lng]}
            icon={ikonLaporan(terpilih?.jenis === "laporan" && terpilih.id === l.id)}
            title={`Laporan baru ${l.kode}`}
            alt={l.kode}
            zIndexOffset={1000}
            eventHandlers={{ click: () => onPilihLaporan(l.id) }}
          />
        ))}
      </MapContainer>
    </PetaAktif>
  );
}
