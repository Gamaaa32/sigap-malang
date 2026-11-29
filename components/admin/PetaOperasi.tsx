"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { MapContainer, Marker, TileLayer } from "react-leaflet";
import type { InsidenBerjalan, LaporanAntre, RumahSakit, UnitPeta } from "@/lib/queries/dispatch";
import { PUSAT_MALANG } from "@/lib/validasi-laporan";
import { PetaAktif } from "@/components/peta/PetaAktif";

type Props = {
  laporan: LaporanAntre[];
  insiden: InsidenBerjalan[];
  unit: UnitPeta[];
  rumahSakit: RumahSakit[];
  terpilih: { jenis: "laporan" | "insiden"; id: number } | null;
  onPilihLaporan: (id: number) => void;
  onPilihInsiden: (id: number) => void;
};

const ikonDiv = (html: string, w: number, h: number) =>
  L.divIcon({ className: "sigap-penanda", html, iconSize: [w, h], iconAnchor: [w / 2, h / 2] });

const cincin = "box-shadow:0 0 0 4px #1E4FD8;";

function ikonLaporan(dipilih: boolean) {
  return ikonDiv(
    `<span style="display:block;width:18px;height:18px;margin:4px;transform:rotate(45deg);background:#FFC72C;border:2.5px solid #14181F;border-radius:3px;${dipilih ? cincin : ""}"></span>`,
    26,
    26,
  );
}

function ikonInsiden(kode: string, dipilih: boolean) {
  return ikonDiv(
    `<span style="display:inline-block;padding:3px 7px;border-radius:6px;background:#B42318;color:#fff;font:800 12px/1.2 'JetBrains Mono',monospace;white-space:nowrap;border:2px solid #fff;${dipilih ? cincin : "box-shadow:0 2px 6px rgba(20,24,31,.3);"}">${kode}</span>`,
    82,
    24,
  );
}

function ikonUnit(u: UnitPeta) {
  const bg = u.status === "bertugas" ? "#5B6370" : u.jenis === "ambulans" ? "#0E7490" : "#1E4FD8";
  return ikonDiv(
    `<span style="display:flex;align-items:center;justify-content:center;width:26px;height:26px;border-radius:50%;background:${bg};border:2px solid #fff;color:#fff;font:800 12px/1 'Public Sans',sans-serif;box-shadow:0 2px 5px rgba(20,24,31,.3)">${u.jenis === "ambulans" ? "A" : "P"}</span>`,
    26,
    26,
  );
}

const ikonRs = ikonDiv(
  `<span style="display:flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:4px;background:#fff;border:2px solid #B42318;color:#B42318;font:900 15px/1 sans-serif">+</span>`,
  22,
  22,
);

export default function PetaOperasi({ laporan, insiden, unit, rumahSakit, terpilih, onPilihLaporan, onPilihInsiden }: Props) {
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
