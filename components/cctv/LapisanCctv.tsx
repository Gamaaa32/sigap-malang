"use client";

import L from "leaflet";
import { Marker, Popup } from "react-leaflet";
import { PORTAL_CCTV } from "@/components/cctv/portal";

type Titik = { id: number; nama: string; lat: number; lng: number; kecamatan?: string };

const ikonCctv = L.divIcon({
  className: "sigap-penanda",
  iconSize: [15, 15],
  iconAnchor: [7.5, 7.5],
  html: `<span style="display:flex;align-items:center;justify-content:center;width:15px;height:15px;border-radius:3px;background:#1F1F1F;box-shadow:0 0 0 1px #fff,0 1px 3px rgba(0,0,0,.24)"><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#F2B705" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7h12v10H3z"/><path d="m15 10 6-3v10l-6-3"/></svg></span>`,
});

/**
 * Penanda CCTV untuk dipasang di dalam MapContainer mana pun.
 * Tidak masuk urutan Tab (bisa ratusan penanda); daftar teksnya tersedia di panel.
 */
export function LapisanCctv({ titik }: { titik: Titik[] }) {
  return titik.map((c) => (
    <Marker key={`cctv-${c.id}`} position={[c.lat, c.lng]} icon={ikonCctv} title={`CCTV ${c.nama}`} alt={`CCTV ${c.nama}`} zIndexOffset={-500} keyboard={false}>
      <Popup>
        <strong>{c.nama}</strong>
        {c.kecamatan && (
          <>
            <br />
            Kec. {c.kecamatan}
          </>
        )}
        <br />
        <a href={PORTAL_CCTV} target="_blank" rel="noopener noreferrer">
          Tonton di portal CCTV Kota Malang
        </a>
      </Popup>
    </Marker>
  ));
}
